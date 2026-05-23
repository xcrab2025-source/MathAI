import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { MathText } from "@/components/MathText";
import { ViewsSparkline } from "@/components/ViewsSparkline";
import {
  newId,
  useAppState,
  type UserBankProblem,
} from "@/data/store";
import type { BankProblem } from "@/data/types";
import { useColors } from "@/hooks/useColors";
import {
  AiError,
  type BankMeta,
  extractProblemsFromPhoto,
  fetchBankMeta,
  fetchBankProblems,
  fetchBankViewsTimeseriesBatch,
  generateBankProblems,
} from "@/lib/api";

type Filter = {
  exam?: "中考" | "高考";
  year?: number;
  region?: string;
  knowledge?: string;
  type?: "选择" | "填空" | "解答";
  archetype?: string;
  reviewStatus?: "approved" | "pending" | "all";
};

type SortMode = "default" | "views";

/** 访问数 >= 此阈值时,在题库列表卡片上显示 🔥 热门标签 */
const HOT_THRESHOLD = 5;

export default function BankScreen(): React.ReactElement {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const { state, update } = useAppState();
  const [meta, setMeta] = useState<BankMeta | null>(null);
  const [filter, setFilter] = useState<Filter>({});
  const [sort, setSort] = useState<SortMode>("default");
  const [items, setItems] = useState<BankProblem[]>([]);
  const [total, setTotal] = useState(0);
  /**
   * 列表里每道题最近 7 天的访问 series。key 为题号;
   * undefined 表示还没拿到批量结果(此时不渲染 sparkline 等数据回来),
   * null 表示后端确认这题没有访问数据(明确隐藏)。
   */
  const [trends, setTrends] = useState<
    Record<string, { date: string; count: number }[] | null>
  >({});
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  /** 用户本地题库，按入库时间倒序展示 */
  const userBankItems = useMemo<UserBankProblem[]>(
    () => state.userBankIds.map((id) => state.userBank[id]).filter((p): p is UserBankProblem => Boolean(p)),
    [state.userBankIds, state.userBank],
  );

  const loadMeta = useCallback(async () => {
    try {
      const m = await fetchBankMeta();
      setMeta(m);
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载题库元数据失败");
    }
  }, []);

  const loadList = useCallback(async (f: Filter, s: SortMode) => {
    setLoading(true);
    setError(null);
    try {
      const r = await fetchBankProblems({
        ...f,
        limit: 50,
        ...(s === "views" ? { sort: "views" as const } : {}),
      });
      setItems(r.items);
      setTotal(r.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载题目失败");
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    void loadList(filter, sort);
  }, [filter, sort, loadList]);

  // 列表更新后,一次性批量拉所有题的最近 7 天访问 series,
  // 给每张卡片右下角画迷你 sparkline。user-* 是本地题,后端没数据,跳过。
  useEffect(() => {
    const ids = items.map((p) => p.id).filter((id) => !id.startsWith("user-"));
    if (ids.length === 0) {
      setTrends({});
      return;
    }
    let cancelled = false;
    fetchBankViewsTimeseriesBatch(ids, 7)
      .then((res) => {
        if (cancelled) return;
        const next: Record<string, { date: string; count: number }[] | null> = {};
        for (const id of ids) {
          const hit = res.items[id];
          // 后端只返回有访问的题:其余 id 显式标 null,告诉 ViewsSparkline 直接隐藏
          next[id] = hit ? hit.series : null;
        }
        setTrends(next);
      })
      .catch(() => {
        // 失败时不画 sparkline,但不影响列表本身
      });
    return () => {
      cancelled = true;
    };
  }, [items]);

  const onGenerate = useCallback(async () => {
    if (generating) return;
    if (!filter.exam) {
      setError("请先选择学段(中考/高考),AI 才能按风格生成");
      return;
    }
    setGenerating(true);
    setError(null);
    try {
      await generateBankProblems({
        exam: filter.exam,
        year: filter.year,
        region: filter.region,
        knowledge: filter.knowledge,
        count: 5,
      });
      await loadMeta();
      await loadList(filter, sort);
    } catch (err) {
      if (err instanceof AiError && err.rateLimited) {
        setError("AI 服务太忙了,请稍后再试");
      } else {
        setError(err instanceof Error ? err.message : "AI 生成失败");
      }
    } finally {
      setGenerating(false);
    }
  }, [filter, sort, generating, loadMeta, loadList]);

  /** 拍照（或相册选图）导入：可一次导入多道题 */
  const onImportPhoto = useCallback(
    async (mode: "camera" | "library") => {
      if (importing) return;
      setImportMessage(null);
      setError(null);
      const fn =
        mode === "camera"
          ? ImagePicker.launchCameraAsync
          : ImagePicker.launchImageLibraryAsync;
      if (mode === "camera") {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) return;
      }
      const r = await fn({
        mediaTypes: "images",
        allowsEditing: false,
        quality: 0.6,
        base64: true,
      });
      if (r.canceled || !r.assets[0]) return;
      const asset = r.assets[0];
      if (!asset.base64) {
        setError("无法读取图片数据，请重试");
        return;
      }
      setImporting(true);
      try {
        const extracted = await extractProblemsFromPhoto(
          asset.base64,
          asset.mimeType ?? "image/jpeg",
        );
        if (extracted.length === 0) {
          setError("没有识别到完整题目，请换张更清晰的图。");
          return;
        }
        const now = new Date().toISOString();
        const items: UserBankProblem[] = extracted.map((p) => ({
          ...p,
          id: newId("user"),
          source: "photo",
          createdAt: now,
          photoUri: asset.uri,
        }));
        update((s) => {
          const nextBank = { ...s.userBank };
          for (const it of items) nextBank[it.id] = it;
          return {
            ...s,
            userBank: nextBank,
            userBankIds: [...items.map((i) => i.id), ...s.userBankIds],
          };
        });
        const animCount = items.filter((p) => p.animation).length;
        setImportMessage(
          `成功导入 ${items.length} 道题${animCount > 0 ? `（其中 ${animCount} 道带动态演示）` : ""}`,
        );
      } catch (err) {
        if (err instanceof AiError && err.rateLimited) {
          setError("AI 服务太忙了，请稍后再试");
        } else {
          setError(err instanceof Error ? err.message : "拍照导入失败");
        }
      } finally {
        setImporting(false);
      }
    },
    [importing, update],
  );

  const filteredRegions = useMemo(() => {
    if (!meta) return [];
    if (!filter.exam) return meta.regions;
    const isMid = filter.exam === "中考";
    return meta.regions.filter((r) =>
      isMid
        ? !/卷$/.test(r) && r !== "全国甲卷"
        : true,
    );
  }, [meta, filter.exam]);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{
        paddingTop: insets.top + 8,
        paddingBottom: insets.bottom + 100,
        paddingHorizontal: 16,
      }}
    >
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </Pressable>
        <Text style={[styles.title, { color: colors.foreground }]}>真题题库</Text>
        <View style={{ width: 22 }} />
      </View>

      <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
        近十年中高考仿真题(全国及广州、北京、上海、江苏、浙江、深圳、杭州 等),
        可按 学段 / 年份 / 地区 / 考点 筛选,并随时让 AI 按当前条件生成更多题目。
      </Text>

      <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
        学段
      </Text>
      <ChipRow
        options={[
          { label: "全部", value: undefined },
          { label: "高考", value: "高考" },
          { label: "中考", value: "中考" },
        ]}
        selected={filter.exam}
        onSelect={(v) =>
          setFilter((f) => ({ ...f, exam: v as Filter["exam"], region: undefined }))
        }
      />

      {meta ? (
        <>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
            年份
          </Text>
          <ChipRow
            options={[
              { label: "全部", value: undefined },
              ...meta.years.map((y) => ({ label: `${y}`, value: y })),
            ]}
            selected={filter.year}
            onSelect={(v) =>
              setFilter((f) => ({ ...f, year: v as number | undefined }))
            }
          />

          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
            地区
          </Text>
          <ChipRow
            options={[
              { label: "全部", value: undefined },
              ...filteredRegions.map((r) => ({ label: r, value: r })),
            ]}
            selected={filter.region}
            onSelect={(v) =>
              setFilter((f) => ({ ...f, region: v as string | undefined }))
            }
          />

          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
            题型
          </Text>
          <ChipRow
            options={[
              { label: "全部", value: undefined },
              ...meta.types.map((t) => ({ label: t, value: t })),
            ]}
            selected={filter.type}
            onSelect={(v) =>
              setFilter((f) => ({ ...f, type: v as Filter["type"] }))
            }
          />

          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
            考点
          </Text>
          <ChipRow
            options={[
              { label: "全部", value: undefined },
              ...meta.knowledge.slice(0, 30).map((k) => ({ label: k, value: k })),
            ]}
            selected={filter.knowledge}
            onSelect={(v) =>
              setFilter((f) => ({ ...f, knowledge: v as string | undefined }))
            }
          />

          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
            审核状态
          </Text>
          <ChipRow
            options={[
              { label: "✅ 仅已审核", value: undefined },
              { label: "🤖 AI 待审", value: "pending" },
              { label: "全部", value: "all" },
            ]}
            selected={filter.reviewStatus}
            onSelect={(v) =>
              setFilter((f) => ({
                ...f,
                reviewStatus: v as Filter["reviewStatus"],
              }))
            }
          />

          {meta.archetypes && meta.archetypes.length > 0 ? (
            <>
              <Text
                style={[styles.sectionLabel, { color: colors.mutedForeground }]}
              >
                经典模型 / 题型
              </Text>
              <ChipRow
                options={[
                  { label: "全部", value: undefined },
                  ...meta.archetypes.map((a) => ({
                    label: `${a.name} (${a.count})`,
                    value: a.name,
                  })),
                ]}
                selected={filter.archetype}
                onSelect={(v) =>
                  setFilter((f) => ({
                    ...f,
                    archetype: v as string | undefined,
                  }))
                }
              />
            </>
          ) : null}
        </>
      ) : null}

      <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
        排序
      </Text>
      <ChipRow
        options={[
          { label: "默认（年份）", value: "default" },
          { label: "🔥 按访问数", value: "views" },
        ]}
        selected={sort}
        onSelect={(v) => setSort((v as SortMode) ?? "default")}
      />

      <View style={styles.summaryRow}>
        <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>
          {loading ? "加载中…" : `共 ${total} 道题`}
        </Text>
        <View style={{ flexDirection: "row", gap: 6 }}>
          <Pressable
            onPress={() => void onImportPhoto("camera")}
            disabled={importing}
            style={[
              styles.genBtn,
              {
                backgroundColor: "#16a34a",
                opacity: importing ? 0.6 : 1,
              },
            ]}
          >
            {importing ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Feather name="camera" size={14} color="#fff" />
            )}
            <Text style={styles.genBtnLabel}>
              {importing ? "识别中…" : "拍照导入"}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => void onGenerate()}
            disabled={generating}
            style={[
              styles.genBtn,
              { backgroundColor: colors.primary, opacity: generating ? 0.6 : 1 },
            ]}
          >
            {generating ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Feather name="zap" size={14} color="#fff" />
            )}
            <Text style={styles.genBtnLabel}>
              {generating ? "AI 生成中…" : "AI 生成"}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* 拍照导入快捷入口 + 反馈 */}
      <View style={{ flexDirection: "row", gap: 6, marginTop: 4 }}>
        <Pressable
          onPress={() => void onImportPhoto("library")}
          disabled={importing}
          style={[
            styles.smallBtn,
            { borderColor: colors.border, backgroundColor: colors.card },
          ]}
        >
          <Feather name="image" size={12} color={colors.foreground} />
          <Text style={{ fontSize: 11, color: colors.foreground }}>
            从相册导入
          </Text>
        </Pressable>
      </View>
      {importMessage ? (
        <View
          style={[
            styles.importMsg,
            { backgroundColor: colors.pastelMint, borderColor: colors.border },
          ]}
        >
          <Feather name="check-circle" size={14} color="#1f4d34" />
          <Text style={{ flex: 1, fontSize: 12, color: colors.foreground }}>
            {importMessage}
          </Text>
        </View>
      ) : null}

      {/* 我的题库 */}
      {userBankItems.length > 0 ? (
        <View style={{ marginTop: 14 }}>
          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
            我的题库（{userBankItems.length}）
          </Text>
          <View style={{ gap: 10, marginTop: 4 }}>
            {userBankItems.map((p) => (
              <Pressable
                key={p.id}
                onPress={() => router.push(`/bank/${encodeURIComponent(p.id)}`)}
                style={({ pressed }) => [
                  styles.card,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <View style={styles.cardHeader}>
                  <View style={styles.badgeRow}>
                    <Badge color="#16a34a">我的</Badge>
                    <Badge color="#7fb8e8">{p.source === "photo" ? "拍照" : "手动"}</Badge>
                    <Badge color="#e88cb6">{p.type}</Badge>
                    {p.animation ? <Badge color="#a99cf2">动态演示</Badge> : null}
                  </View>
                  <Feather
                    name="chevron-right"
                    size={16}
                    color={colors.mutedForeground}
                  />
                </View>
                <MathText size={13} style={{ marginTop: 8 }}>
                  {truncate(p.prompt, 140)}
                </MathText>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      {error ? (
        <View
          style={[
            styles.errorBox,
            { borderColor: colors.destructive, backgroundColor: colors.destructive + "12" },
          ]}
        >
          <Text style={{ color: colors.destructive, fontSize: 12 }}>{error}</Text>
        </View>
      ) : null}

      <View style={{ gap: 10, marginTop: 8 }}>
        {items.map((p) => (
          <Pressable
            key={p.id}
            onPress={() => router.push(`/bank/${encodeURIComponent(p.id)}`)}
            style={({ pressed }) => [
              styles.card,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <View style={styles.cardHeader}>
              <View style={styles.badgeRow}>
                <Badge color={p.exam === "高考" ? "#a99cf2" : "#7fd0a8"}>
                  {p.exam}
                </Badge>
                <Badge color="#e6c14b">{`${p.year}`}</Badge>
                <Badge color="#7fb8e8">{p.region}</Badge>
                <Badge color="#e88cb6">{p.type}</Badge>
                {(p.views ?? 0) >= HOT_THRESHOLD ? (
                  <Badge color="#ef4444">{`🔥 已被打开 ${p.views} 次`}</Badge>
                ) : null}
                {p.alias ? (
                  <Badge color="#7c4dff">
                    {p.aliasViews && p.aliasViews > 0
                      ? `🏷️ /s/${p.alias}·${p.aliasViews}次`
                      : `🏷️ /s/${p.alias}`}
                  </Badge>
                ) : null}
              </View>
              <Feather
                name="chevron-right"
                size={16}
                color={colors.mutedForeground}
              />
            </View>
            <MathText size={13} style={{ marginTop: 8 }}>
              {truncate(p.prompt, 140)}
            </MathText>
            <View style={styles.cardFooter}>
              <View style={styles.tagRow}>
                {p.archetype ? (
                  <View
                    key="archetype"
                    style={[
                      styles.kTag,
                      { backgroundColor: colors.pastelPeach },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 10,
                        color: colors.foreground,
                        fontWeight: "600",
                      }}
                    >
                      {`📐 ${p.archetype}`}
                    </Text>
                  </View>
                ) : null}
                {p.needsReview ? (
                  <View
                    key="needsReview"
                    style={[
                      styles.kTag,
                      { backgroundColor: "#fde68a" },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 10,
                        color: "#92400e",
                        fontWeight: "600",
                      }}
                    >
                      🤖 AI 待审
                    </Text>
                  </View>
                ) : null}
                {p.knowledge.slice(0, 4).map((k) => (
                  <View
                    key={k}
                    style={[
                      styles.kTag,
                      { backgroundColor: colors.pastelLavender },
                    ]}
                  >
                    <Text
                      style={{ fontSize: 10, color: colors.foreground }}
                    >
                      {k}
                    </Text>
                  </View>
                ))}
              </View>
              {/* 右下角迷你 sparkline:批量数据未到时不渲染,
                  返回明确为 null 也不渲染（这道题没有访问数据） */}
              <ViewsSparkline
                id={p.id}
                days={7}
                width={48}
                height={14}
                series={trends[p.id] ?? null}
              />
            </View>
          </Pressable>
        ))}
        {!loading && items.length === 0 ? (
          <View
            style={[
              styles.empty,
              { borderColor: colors.border, backgroundColor: colors.card },
            ]}
          >
            <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>
              当前条件下没有题目,可以试着用上方"AI 按当前条件生成"补充几道。
            </Text>
          </View>
        ) : null}
      </View>
    </ScrollView>
  );
}

function ChipRow({
  options,
  selected,
  onSelect,
}: {
  options: { label: string; value: string | number | undefined }[];
  selected: string | number | undefined;
  onSelect: (v: string | number | undefined) => void;
}): React.ReactElement {
  const colors = useColors();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 6, paddingVertical: 4 }}
    >
      {options.map((o) => {
        const active = o.value === selected;
        return (
          <Pressable
            key={`${o.label}-${o.value ?? "all"}`}
            onPress={() => onSelect(o.value)}
            style={[
              styles.chip,
              {
                backgroundColor: active ? colors.primary : colors.card,
                borderColor: active ? colors.primary : colors.border,
              },
            ]}
          >
            <Text
              style={{
                color: active ? "#fff" : colors.foreground,
                fontSize: 12,
                fontFamily: active
                  ? "Inter_600SemiBold"
                  : "Inter_400Regular",
              }}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

function Badge({
  color,
  children,
}: {
  color: string;
  children: string;
}): React.ReactElement {
  return (
    <View style={[styles.badge, { backgroundColor: color + "26", borderColor: color }]}>
      <Text style={{ fontSize: 10, color: "#333" }}>{children}</Text>
    </View>
  );
}

function truncate(s: string, n: number): string {
  if (s.length <= n) return s;
  return s.slice(0, n) + "…";
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  title: { fontSize: 18, fontFamily: "Inter_700Bold" },
  subtitle: { fontSize: 12, lineHeight: 18, marginBottom: 12 },
  sectionLabel: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    marginTop: 10,
    marginBottom: 2,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 14,
    marginBottom: 6,
  },
  genBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  genBtnLabel: { color: "#fff", fontSize: 12, fontFamily: "Inter_600SemiBold" },
  errorBox: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginTop: 6,
  },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  badgeRow: { flexDirection: "row", gap: 4, flexWrap: "wrap", flex: 1 },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  tagRow: { flexDirection: "row", gap: 4, flexWrap: "wrap", flex: 1 },
  cardFooter: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 8,
    marginTop: 8,
  },
  kTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  empty: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
  },
  smallBtn: {
    flexDirection: "row",
    gap: 4,
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
  },
  importMsg: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 8,
  },
});
