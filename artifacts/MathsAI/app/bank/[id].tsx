import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { MathText } from "@/components/MathText";
import { QuestionCard } from "@/components/QuestionCard";
import { ShareCardModal } from "@/components/ShareCardModal";
import { ViewsSparkline } from "@/components/ViewsSparkline";
import type { BankProblem } from "@/data/types";
import { useAppState } from "@/data/store";
import { useColors } from "@/hooks/useColors";
import {
  AiError,
  extractAnimationForProblem,
  fetchBankProblem,
  fetchBankShortLink,
  recordBankView,
  type BankShortLinkInfo,
} from "@/lib/api";
import { emitFigureT } from "@/lib/figureBus";
import { isValidAnimation } from "@/components/InteractiveFigure";
import { getStoryScene, hasStoryScene } from "@/lib/scenes";
import type { FigureAnimation, ProblemSolution } from "@/data/types";

function buildLongShareUrl(id: string): string {
  if (Platform.OS === "web" && typeof window !== "undefined") {
    const { origin, pathname } = window.location;
    const base = pathname.replace(/\/bank\/.*$/, "");
    return `${origin}${base}/bank/${id}`;
  }
  const domain =
    process.env["EXPO_PUBLIC_DOMAIN"] ?? process.env["REPLIT_DEV_DOMAIN"];
  if (domain) {
    const stripped = domain.replace(/^https?:\/\//, "").replace(/\/$/, "");
    return `https://${stripped}/bank/${id}`;
  }
  return `mathsai://bank/${id}`;
}

function buildShortShareUrl(shortPath: string): string {
  // shortPath comes from the API as `/s/<code>`
  if (Platform.OS === "web" && typeof window !== "undefined") {
    return `${window.location.origin}${shortPath}`;
  }
  const domain =
    process.env["EXPO_PUBLIC_DOMAIN"] ?? process.env["REPLIT_DEV_DOMAIN"];
  if (domain) {
    const stripped = domain.replace(/^https?:\/\//, "").replace(/\/$/, "");
    return `https://${stripped}${shortPath}`;
  }
  return `mathsai:/${shortPath}`;
}

export default function BankProblemScreen(): React.ReactElement {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const id = typeof params.id === "string" ? params.id : "";
  const { state, update } = useAppState();
  const [problem, setProblem] = useState<BankProblem | null>(null);
  const [views, setViews] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [shortInfo, setShortInfo] = useState<BankShortLinkInfo | null>(null);
  const [shareUrl, setShareUrl] = useState<string>(() => buildLongShareUrl(id));

  // 优先使用别名路径(若老师给这道题设了易记别名),否则用随机短码,
  // 都拿不到时回退到长链。
  useEffect(() => {
    if (shortInfo?.aliasPath) {
      setShareUrl(buildShortShareUrl(shortInfo.aliasPath));
    } else if (shortInfo?.path) {
      setShareUrl(buildShortShareUrl(shortInfo.path));
    } else {
      setShareUrl(buildLongShareUrl(id));
    }
  }, [shortInfo, id]);

  // Fetch a short share link for this problem so the URL pasted into chats
  // and the QR code stay compact and easy to read out loud. Falls back to the
  // long URL if the request fails for any reason (offline, server down).
  // Local user-bank items (id prefix `user-`) aren't on the server, so we
  // skip them and keep the long link.
  useEffect(() => {
    if (!id) return;
    setShortInfo(null);
    if (id.startsWith("user-")) return;
    let cancelled = false;
    fetchBankShortLink(id)
      .then((res) => {
        if (cancelled) return;
        setShortInfo(res);
      })
      .catch(() => {
        // keep long fallback url
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    let mounted = true;
    if (!id) return;
    // id 变化时先清空旧状态，避免错误粘连
    setError(null);
    setProblem(null);
    setViews(null);
    // 用户本地题库（user- 前缀）：直接从 store 读，不走网络
    if (id.startsWith("user-")) {
      const local = state.userBank[id];
      if (local) {
        const asBank: BankProblem = {
          ...local,
          exam: "中考",
          year: new Date(local.createdAt).getFullYear(),
          region: "我的",
          source: "拍照入库",
        };
        setProblem(asBank);
      } else {
        setError("题目已被删除或未同步到本机");
      }
      return () => {
        mounted = false;
      };
    }
    fetchBankProblem(id)
      .then((p) => {
        if (!mounted) return;
        setError(null);
        setProblem(p);
        if (typeof p.views === "number") setViews(p.views);
        update((s) => ({
          ...s,
          problemBank: { ...s.problemBank, [p.id]: p },
        }));
      })
      .catch((err) => {
        if (mounted) {
          setError(err instanceof Error ? err.message : "题目加载失败");
        }
      });
    // 记录一次访问（按天去重，仅统计题号维度，不存任何用户标识）
    recordBankView(id)
      .then((res) => {
        if (mounted) setViews(res.views);
      })
      .catch(() => {
        // 静默失败：访问统计是次要功能，不应影响题目展示
      });
    return () => {
      mounted = false;
    };
  }, [id, update, state.userBank]);

  // 本地"AI 生成动画"覆盖层：拿来改写当前题的 animation / solution
  const override = state.bankAnimationOverrides[id];
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const generateAnimation = async (): Promise<void> => {
    if (!problem || generating) return;
    setGenerating(true);
    setGenError(null);
    try {
      const out = await extractAnimationForProblem({
        prompt: problem.prompt,
        figureSvg: problem.figureSvg,
      });
      const anim = isValidAnimation(out.animation)
        ? (out.animation as FigureAnimation)
        : null;
      const sol =
        out.solution &&
        typeof out.solution === "object" &&
        Array.isArray((out.solution as { steps?: unknown }).steps)
          ? (out.solution as ProblemSolution)
          : null;
      if (!anim && !sol) {
        setGenError("AI 觉得这道题不适合做动点演示，已略过。");
        return;
      }
      update((s) => ({
        ...s,
        bankAnimationOverrides: {
          ...s.bankAnimationOverrides,
          [id]: { animation: anim, solution: sol, generatedAt: new Date().toISOString() },
        },
      }));
    } catch (err) {
      setGenError(
        err instanceof AiError ? err.message : "生成失败，请稍后再试",
      );
    } finally {
      setGenerating(false);
    }
  };
  const clearOverride = (): void => {
    update((s) => {
      const next = { ...s.bankAnimationOverrides };
      delete next[id];
      return { ...s, bankAnimationOverrides: next };
    });
  };

  // 把 override / 故事模式动画合并到 problem 上，喂给 QuestionCard / SolutionPanel
  // 优先级：用户AI改写 > 题目自带的有效 animation > 按 archetype 命中的故事模式模板
  // 注意：题目自带 animation 若校验失败，应当回退到故事模板而非把无效数据传下去
  const storyScene = problem ? getStoryScene(problem.archetype) : null;
  const builtinAnimation = isValidAnimation(problem?.animation)
    ? (problem!.animation as FigureAnimation)
    : null;
  const effectiveProblem: BankProblem | null = problem
    ? {
        ...problem,
        animation:
          override?.animation ?? builtinAnimation ?? storyScene ?? undefined,
        solution: override?.solution ?? problem.solution,
      }
    : null;
  const effectiveSolution = effectiveProblem?.solution ?? null;
  const hasAnyAnimation = isValidAnimation(effectiveProblem?.animation);
  const usingStoryScene =
    !override?.animation && !builtinAnimation && hasStoryScene(problem?.archetype);

  const isFavorite = state.favorites.includes(id);
  const toggleFavorite = (): void => {
    update((s) => ({
      ...s,
      favorites: isFavorite
        ? s.favorites.filter((f) => f !== id)
        : [...s.favorites, id],
    }));
  };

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
        <Text style={[styles.title, { color: colors.foreground }]}>题目详情</Text>
        <View style={styles.headerActions}>
          {problem ? (
            <Pressable onPress={() => setShareOpen(true)} hitSlop={12}>
              <Feather name="share-2" size={20} color={colors.foreground} />
            </Pressable>
          ) : null}
          <Pressable onPress={toggleFavorite} hitSlop={12}>
            <Feather
              name="star"
              size={22}
              color={isFavorite ? colors.primary : colors.mutedForeground}
            />
          </Pressable>
        </View>
      </View>

      {problem ? (
        <ShareCardModal
          visible={shareOpen}
          onClose={() => setShareOpen(false)}
          problem={problem}
          shareUrl={shareUrl}
          shortInfo={shortInfo}
          onShortInfoChange={setShortInfo}
        />
      ) : null}

      {error ? (
        <View
          style={[
            styles.errorBox,
            {
              borderColor: colors.destructive,
              backgroundColor: colors.destructive + "12",
            },
          ]}
        >
          <Text style={{ color: colors.destructive, fontSize: 12 }}>{error}</Text>
        </View>
      ) : !problem ? (
        <View style={{ marginTop: 40, alignItems: "center" }}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : (
        <>
          {!id.startsWith("user-") && views !== null ? (
            <View
              style={[
                styles.viewsRow,
                { backgroundColor: colors.muted, borderColor: colors.border },
              ]}
            >
              <Feather name="eye" size={12} color={colors.mutedForeground} />
              <Text style={{ fontSize: 11, color: colors.mutedForeground }}>
                {`已被打开 ${views} 次`}
              </Text>
              <ViewsSparkline
                id={id}
                days={14}
                onTotal={(t) =>
                  setViews((v) => (v === null ? t : Math.max(v, t)))
                }
              />
              <Text style={{ fontSize: 10, color: colors.mutedForeground }}>
                近 14 天
              </Text>
            </View>
          ) : null}
          <View style={styles.metaRow}>
            <Tag color="#a99cf2">{problem.exam}</Tag>
            <Tag color="#e6c14b">{`${problem.year}`}</Tag>
            <Tag color="#7fb8e8">{problem.region}</Tag>
            <Tag color="#e88cb6">{problem.type}</Tag>
            {problem.source ? (
              <Text
                style={{
                  fontSize: 11,
                  color: colors.mutedForeground,
                  marginLeft: 4,
                  alignSelf: "center",
                }}
              >
                {problem.source}
              </Text>
            ) : null}
          </View>
          {usingStoryScene ? (
            <View
              style={{
                marginTop: 12,
                paddingVertical: 8,
                paddingHorizontal: 12,
                borderRadius: 10,
                backgroundColor: "rgba(245,158,11,0.12)",
                borderWidth: 1,
                borderColor: "rgba(245,158,11,0.35)",
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
              }}
            >
              <Text style={{ fontSize: 16 }}>🎭</Text>
              <Text
                style={{
                  flex: 1,
                  fontSize: 12,
                  color: colors.foreground,
                  lineHeight: 18,
                }}
              >
                故事模式：把「{problem.archetype}」模型变成小漫画，拖动滑块或点下方解题步骤可看完整剧情。
              </Text>
            </View>
          ) : null}
          <View style={{ marginTop: 12 }}>
            <QuestionCard problem={effectiveProblem ?? problem} index={0} />
          </View>

          {/* "AI 生成动画" 兜底按钮：原题没有 animation 时显示 */}
          {!hasAnyAnimation ? (
            <View
              style={{
                marginTop: 12,
                padding: 12,
                borderRadius: 10,
                borderWidth: 1,
                borderStyle: "dashed",
                borderColor: colors.border,
                backgroundColor: colors.muted,
                gap: 8,
              }}
            >
              <Text style={{ fontSize: 12, color: colors.mutedForeground }}>
                这道题没自带几何动画，可以让 AI 试着帮你生成一份动点演示。
              </Text>
              <Pressable
                onPress={generateAnimation}
                disabled={generating}
                style={{
                  alignSelf: "flex-start",
                  paddingVertical: 8,
                  paddingHorizontal: 14,
                  borderRadius: 8,
                  backgroundColor: generating ? colors.border : colors.primary,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                {generating ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Feather name="zap" size={14} color="#fff" />
                )}
                <Text style={{ color: "#fff", fontSize: 12, fontFamily: "Inter_500Medium" }}>
                  {generating ? "生成中…" : "AI 生成动画"}
                </Text>
              </Pressable>
              {genError ? (
                <Text style={{ fontSize: 11, color: colors.destructive }}>
                  {genError}
                </Text>
              ) : null}
            </View>
          ) : override ? (
            <View style={{ marginTop: 8, flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text style={{ fontSize: 11, color: colors.mutedForeground }}>
                动画由 AI 临时生成
              </Text>
              <Pressable onPress={clearOverride} hitSlop={6}>
                <Text style={{ fontSize: 11, color: colors.primary }}>移除</Text>
              </Pressable>
            </View>
          ) : null}

          {effectiveSolution &&
          (effectiveSolution.chain.length > 0 ||
            effectiveSolution.steps.length > 0 ||
            effectiveSolution.method) ? (
            <SolutionPanel
              solution={effectiveSolution}
              onStepPress={(step) => {
                if (typeof step.t === "number") emitFigureT(step.t);
              }}
            />
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

function Tag({ color, children }: { color: string; children: string }): React.ReactElement {
  return (
    <View style={[styles.tag, { backgroundColor: color + "26", borderColor: color }]}>
      <Text style={{ fontSize: 10, color: "#333" }}>{children}</Text>
    </View>
  );
}

/**
 * 拍照入库时随题保存的解题思路面板：方法 → 思路链 → 分步推理。
 * 让用户回看自己的题库时，立刻看懂"第一步该怎么想"。
 */
function SolutionPanel({
  solution,
  onStepPress,
}: {
  solution: NonNullable<BankProblem["solution"]>;
  onStepPress?: (step: NonNullable<BankProblem["solution"]>["steps"][number]) => void;
}): React.ReactElement {
  const colors = useColors();
  const stepColors = [
    colors.nodeLavender,
    colors.nodeSky,
    colors.nodeMint,
    colors.nodePeach,
    colors.nodePink,
  ];
  return (
    <View style={{ marginTop: 14, gap: 10 }}>
      <View
        style={[
          styles.solutionMeta,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Text
          style={{
            fontSize: 11,
            color: colors.mutedForeground,
            fontFamily: "Inter_600SemiBold",
          }}
        >
          解题思路
        </Text>
        {solution.method ? (
          <Text
            style={{
              marginTop: 6,
              fontSize: 12,
              color: colors.primary,
              fontFamily: "Inter_600SemiBold",
            }}
          >
            方法：{solution.method}
          </Text>
        ) : null}
        {solution.chain.length > 0 ? (
          <View style={{ marginTop: 6, gap: 4 }}>
            {solution.chain.map((c, i) => (
              <Text key={i} style={{ fontSize: 12, color: colors.foreground }}>
                · {c}
              </Text>
            ))}
          </View>
        ) : null}
      </View>
      {solution.steps.length > 0 ? (
        <View style={{ gap: 8 }}>
          {solution.steps.map((step, idx) => (
            <Pressable
              key={step.id}
              onPress={() => onStepPress?.(step)}
              disabled={typeof step.t !== "number"}
              style={[
                styles.solutionStep,
                {
                  backgroundColor: colors.card,
                  borderColor:
                    typeof step.t === "number" ? colors.primary : colors.border,
                  borderWidth: typeof step.t === "number" ? 1.5 : 1,
                },
              ]}
            >
              <View
                style={[
                  styles.solutionBadge,
                  {
                    backgroundColor:
                      (stepColors[idx % stepColors.length] ?? "#999") + "33",
                  },
                ]}
              >
                <Text
                  style={{
                    color: colors.foreground,
                    fontFamily: "Inter_700Bold",
                    fontSize: 12,
                  }}
                >
                  {idx + 1}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: 13,
                    fontFamily: "Inter_600SemiBold",
                    color: colors.foreground,
                  }}
                >
                  {step.title}
                </Text>
                <MathText size={12} style={{ marginTop: 6 }}>
                  {step.detail}
                </MathText>
                {typeof step.t === "number" ? (
                  <Text
                    style={{
                      marginTop: 4,
                      fontSize: 10,
                      color: colors.primary,
                      fontFamily: "Inter_500Medium",
                    }}
                  >
                    ▸ 点这步看动画跳到 t={step.t.toFixed(2)}
                  </Text>
                ) : null}
              </View>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  title: { fontSize: 18, fontFamily: "Inter_700Bold" },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
    marginTop: 6,
  },
  viewsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    marginTop: 4,
  },
  tag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  errorBox: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginTop: 12,
  },
  solutionMeta: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  solutionStep: {
    flexDirection: "row",
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  solutionBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
});
