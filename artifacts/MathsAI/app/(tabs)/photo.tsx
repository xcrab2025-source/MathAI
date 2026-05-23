import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { Image } from "expo-image";
import { useState } from "react";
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
import {
  InteractiveFigure,
  isValidAnimation,
} from "@/components/InteractiveFigure";
import type { Problem } from "@/data/types";
import {
  newId,
  useAppState,
  type PhotoSolutionRecord,
  type UserBankProblem,
} from "@/data/store";
import { useColors } from "@/hooks/useColors";
import {
  AiError,
  extractProblemsFromPhoto,
  extractAnimationForProblem,
} from "@/lib/api";
import { getStoryScene, hasStoryScene } from "@/lib/scenes";
import type { FigureAnimation, ProblemSolution } from "@/data/types";

/**
 * 对没有有效 animation 但带有 archetype 的题，自动套用对应的场景模板动画。
 * 这样拍照新题也能命中 15 个预设动画模板，而不只是题库里预标注的题。
 */
function enrichWithStoryScene(problems: Problem[]): Problem[] {
  return problems.map((p) => {
    if (!isValidAnimation(p.animation) && p.archetype && hasStoryScene(p.archetype)) {
      const scene = getStoryScene(p.archetype);
      if (scene) return { ...p, animation: scene };
    }
    return p;
  });
}

/** 把 extract 返回的第一道题转成 PhotoSolutionRecord，用于"看解题"预览（避免再多调一次 AI） */
function previewFromExtracted(items: Problem[]): PhotoSolutionRecord | null {
  if (items.length === 0) return null;
  const p = items[0];
  if (!p) return null;
  const sol = p.solution;
  return {
    prompt: p.prompt,
    method: sol?.method ?? "",
    chain: sol?.chain ?? [],
    steps:
      sol?.steps && sol.steps.length > 0
        ? sol.steps
        : [
            {
              id: "s1",
              title: "解析",
              detail: p.explanation || p.answer || "（AI 未给出步骤，可在题库里查看完整解析）",
            },
          ],
    variants: [],
  };
}

/** 难度色块 */
function DifficultyBadge({ value, colors }: { value: number; colors: ReturnType<typeof useColors> }) {
  const label = value < 0.4 ? "简单" : value < 0.7 ? "中等" : "难";
  const bg = value < 0.4 ? colors.pastelMint : value < 0.7 ? colors.pastelLavender : colors.pastelPink;
  return (
    <View style={{ backgroundColor: bg, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 }}>
      <Text style={{ fontSize: 10, color: colors.foreground }}>{label}</Text>
    </View>
  );
}

/** 单道额外题目卡片（第 2、3… 道） */
function ExtraProblemCard({
  problem,
  index,
  colors,
}: {
  problem: Problem;
  index: number;
  colors: ReturnType<typeof useColors>;
}) {
  const [expanded, setExpanded] = useState(false);
  const sol = problem.solution;
  const hasAnim = problem.animation && isValidAnimation(problem.animation);

  return (
    <View
      style={[
        extraStyles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <Pressable
        onPress={() => setExpanded((v) => !v)}
        style={extraStyles.header}
      >
        <View style={extraStyles.headerLeft}>
          <View
            style={[
              extraStyles.indexBadge,
              { backgroundColor: colors.primary + "22" },
            ]}
          >
            <Text
              style={{ fontSize: 12, color: colors.primary, fontFamily: "Inter_700Bold" }}
            >
              {index}
            </Text>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
              <Text style={{ fontSize: 11, color: colors.mutedForeground }}>
                {problem.type}
              </Text>
              <DifficultyBadge value={problem.difficulty} colors={colors} />
              {hasAnim ? (
                <View
                  style={{ backgroundColor: colors.primary + "18", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 }}
                >
                  <Text style={{ fontSize: 10, color: colors.primary }}>含动画</Text>
                </View>
              ) : null}
            </View>
            <MathText size={12} style={{ color: colors.foreground }}>
              {problem.prompt}
            </MathText>
          </View>
        </View>
        <Feather
          name={expanded ? "chevron-up" : "chevron-down"}
          size={16}
          color={colors.mutedForeground}
        />
      </Pressable>

      {expanded ? (
        <View style={{ gap: 8, marginTop: 8 }}>
          {/* Knowledge tags */}
          {problem.knowledge.length > 0 ? (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4 }}>
              {problem.knowledge.map((k, i) => (
                <View
                  key={i}
                  style={{
                    backgroundColor: colors.pastelLavender,
                    paddingHorizontal: 7,
                    paddingVertical: 2,
                    borderRadius: 6,
                  }}
                >
                  <Text style={{ fontSize: 10, color: colors.foreground }}>{k}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {/* Animation figure */}
          {hasAnim && problem.animation ? (
            <InteractiveFigure animation={problem.animation} height={200} />
          ) : null}

          {/* Solution method + chain */}
          {sol?.method ? (
            <Text style={{ fontSize: 12, color: colors.primary, fontFamily: "Inter_600SemiBold" }}>
              解题方法：{sol.method}
            </Text>
          ) : null}
          {sol?.chain && sol.chain.length > 0 ? (
            <View style={{ gap: 3 }}>
              {sol.chain.map((c, i) => (
                <Text key={i} style={{ fontSize: 12, color: colors.foreground }}>
                  · {c}
                </Text>
              ))}
            </View>
          ) : null}

          {/* Steps */}
          {sol?.steps && sol.steps.length > 0 ? (
            <View style={{ gap: 6 }}>
              {sol.steps.map((step, i) => (
                <View
                  key={step.id}
                  style={[
                    extraStyles.stepRow,
                    { backgroundColor: colors.background, borderColor: colors.border },
                  ]}
                >
                  <Text style={{ fontSize: 11, fontFamily: "Inter_600SemiBold", color: colors.foreground, marginBottom: 2 }}>
                    {i + 1}. {step.title}
                  </Text>
                  <MathText size={11}>{step.detail}</MathText>
                </View>
              ))}
            </View>
          ) : problem.explanation ? (
            <MathText size={12}>{problem.explanation}</MathText>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const extraStyles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  headerLeft: {
    flex: 1,
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
  },
  indexBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  stepRow: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
});

export default function PhotoSolverScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { state, update } = useAppState();
  const [uri, setUri] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [solution, setSolution] = useState<PhotoSolutionRecord | null>(null);
  const [revealed, setRevealed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [savingToBank, setSavingToBank] = useState(false);
  const [savedCount, setSavedCount] = useState<number | null>(null);
  const [base64, setBase64] = useState<string | null>(null);
  const [mime, setMime] = useState<string>("image/jpeg");
  const [extractedCache, setExtractedCache] = useState<Problem[]>([]);
  const [animGenQueue, setAnimGenQueue] = useState<string[]>([]);
  const [animGenDone, setAnimGenDone] = useState(0);

  const haptic = (s: Haptics.ImpactFeedbackStyle): void => {
    if (Platform.OS !== "web") void Haptics.impactAsync(s);
  };

  const revealStepsProgressively = (count: number): void => {
    setRevealed(1);
    let n = 1;
    const t = setInterval(() => {
      n++;
      setRevealed(n);
      haptic(Haptics.ImpactFeedbackStyle.Light);
      if (n >= count) clearInterval(t);
    }, 500);
  };

  const pick = async (mode: "camera" | "library"): Promise<void> => {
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
      allowsEditing: true,
      quality: 0.6,
      base64: true,
    });
    if (r.canceled || !r.assets[0]) return;

    const asset = r.assets[0];
    const u = asset.uri;
    setUri(u);
    setSolution(null);
    setRevealed(0);
    setError(null);
    setSavedCount(null);
    setAnalyzing(true);
    haptic(Haptics.ImpactFeedbackStyle.Light);

    try {
      if (!asset.base64) {
        throw new AiError("无法读取图片数据,请重试", 0, false);
      }
      const mimeType = asset.mimeType ?? "image/jpeg";
      setBase64(asset.base64);
      setMime(mimeType);
      const extracted = await extractProblemsFromPhoto(asset.base64, mimeType);
      const enriched = enrichWithStoryScene(extracted);
      setExtractedCache(enriched);
      const result = previewFromExtracted(enriched);
      if (!result) {
        setAnalyzing(false);
        setError("没有从图中识别到完整题目，请换张更清晰的图试试。");
        return;
      }
      setSolution(result);
      setAnalyzing(false);
      revealStepsProgressively(result.steps.length || 1);
      const photoId = newId("photo");
      update((s) => ({
        ...s,
        photoHistory: [
          {
            id: photoId,
            date: new Date().toISOString(),
            preview: u,
            solution: result,
          },
          ...s.photoHistory,
        ].slice(0, 10),
      }));
    } catch (err) {
      setAnalyzing(false);
      const msg =
        err instanceof AiError
          ? err.rateLimited
            ? `AI 服务繁忙,请稍后再试 (${err.message})`
            : err.message
          : err instanceof Error
            ? err.message
            : "AI 分析失败,请稍后再试";
      setError(msg);
    }
  };

  const reset = (): void => {
    setUri(null);
    setRevealed(0);
    setAnalyzing(false);
    setSolution(null);
    setError(null);
    setSavedCount(null);
    setBase64(null);
    setExtractedCache([]);
    setAnimGenQueue([]);
    setAnimGenDone(0);
  };

  /**
   * 对已保存到 userBank 但没有动画（且 archetype 没有匹配模板）的题目，
   * 在后台依次调用 AI 生成几何动画 + 解题思路，存入 bankAnimationOverrides。
   * 非阻塞、静默失败。
   */
  const generateAnimationsForItems = async (
    items: UserBankProblem[],
  ): Promise<void> => {
    let done = 0;
    for (const item of items) {
      try {
        const out = await extractAnimationForProblem({
          prompt: item.prompt,
          figureSvg: item.figureSvg,
        });
        const anim =
          out.animation && isValidAnimation(out.animation)
            ? (out.animation as FigureAnimation)
            : null;
        const rawSol = out.solution as Record<string, unknown> | null;
        const sol =
          rawSol &&
          typeof rawSol === "object" &&
          Array.isArray(rawSol["steps"])
            ? (rawSol as unknown as ProblemSolution)
            : null;
        if (anim || sol) {
          update((s) => ({
            ...s,
            bankAnimationOverrides: {
              ...s.bankAnimationOverrides,
              [item.id]: {
                animation: anim,
                solution: sol,
                generatedAt: new Date().toISOString(),
              },
            },
          }));
        }
      } catch {
        // best-effort, silently skip
      } finally {
        done++;
        setAnimGenDone(done);
        setAnimGenQueue((q) => q.filter((id) => id !== item.id));
      }
    }
  };

  const saveToBank = async (): Promise<void> => {
    if (savingToBank || extractedCache.length === 0) return;
    setSavingToBank(true);
    setError(null);
    try {
      const now = new Date().toISOString();
      const items: UserBankProblem[] = extractedCache.map((p) => ({
        ...p,
        id: newId("user"),
        source: "photo",
        createdAt: now,
        photoUri: uri ?? undefined,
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
      setSavedCount(items.length);
      setAnimGenDone(0);
      haptic(Haptics.ImpactFeedbackStyle.Medium);

      // 后台为无动画、无场景模板的题目自动生成 AI 动画解题
      const needsAnim = items.filter(
        (it) => !isValidAnimation(it.animation) && !hasStoryScene(it.archetype),
      );
      if (needsAnim.length > 0) {
        setAnimGenQueue(needsAnim.map((it) => it.id));
        void generateAnimationsForItems(needsAnim);
      }
    } catch (err) {
      const msg =
        err instanceof AiError
          ? err.rateLimited
            ? `AI 服务繁忙，请稍后再试 (${err.message})`
            : err.message
          : err instanceof Error
            ? err.message
            : "入库失败，请稍后再试";
      setError(msg);
    } finally {
      setSavingToBank(false);
    }
  };

  const loadHistory = (h: AppState["photoHistory"][number]): void => {
    setUri(h.preview);
    setError(null);
    if (h.solution) {
      setSolution(h.solution);
      setRevealed(h.solution.steps.length);
    } else {
      setSolution(null);
      setRevealed(0);
    }
    setExtractedCache([]);
  };

  const stepColors = [
    colors.nodeLavender,
    colors.nodeSky,
    colors.nodeMint,
    colors.nodePeach,
    colors.nodePink,
  ];

  const firstProblem = extractedCache[0];
  const hasFirstAnimation =
    !!firstProblem?.animation && isValidAnimation(firstProblem.animation);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{
        paddingTop: insets.top + 12,
        paddingBottom: insets.bottom + 100,
        paddingHorizontal: 16,
      }}
    >
      <Text style={[styles.title, { color: colors.foreground }]}>拍照解题</Text>
      <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
        从拍题到出解析,一步省去繁琐输入,效率翻倍
      </Text>

      {!uri ? (
        <View style={styles.actionsRow}>
          <Pressable
            onPress={() => pick("camera")}
            style={[
              styles.bigAction,
              { backgroundColor: colors.pastelLavender },
            ]}
          >
            <Feather name="camera" size={28} color={colors.primary} />
            <Text style={[styles.bigLabel, { color: colors.foreground }]}>
              拍摄题目
            </Text>
          </Pressable>
          <Pressable
            onPress={() => pick("library")}
            style={[
              styles.bigAction,
              { backgroundColor: colors.pastelMint },
            ]}
          >
            <Feather name="image" size={28} color="#1f4d34" />
            <Text style={[styles.bigLabel, { color: colors.foreground }]}>
              上传图片
            </Text>
          </Pressable>
        </View>
      ) : (
        <View
          style={[
            styles.previewCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Image
            source={{ uri }}
            style={styles.previewImage}
            contentFit="cover"
          />
          <Pressable onPress={reset} style={styles.resetBtn}>
            <Feather name="x" size={14} color={colors.foreground} />
          </Pressable>
        </View>
      )}

      {analyzing ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.mutedForeground }]}>
            AI 正在识别公式与考点…
          </Text>
        </View>
      ) : null}

      {error ? (
        <View
          style={[
            styles.errorCard,
            { backgroundColor: colors.pastelPink, borderColor: colors.border },
          ]}
        >
          <Feather name="alert-circle" size={16} color="#7a1d4a" />
          <Text style={{ flex: 1, color: colors.foreground, fontSize: 12 }}>
            {error}
          </Text>
        </View>
      ) : null}

      {solution ? (
        <View style={{ gap: 12, marginTop: 16 }}>
          {/* ── 题目 / 方法 / 思路链 ── */}
          <View
            style={[
              styles.metaCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <Text
                style={{
                  fontSize: 11,
                  color: colors.mutedForeground,
                  fontFamily: "Inter_600SemiBold",
                  flex: 1,
                }}
              >
                识别题目
              </Text>
              {extractedCache.length > 1 ? (
                <View
                  style={{
                    backgroundColor: colors.primary + "18",
                    paddingHorizontal: 8,
                    paddingVertical: 2,
                    borderRadius: 8,
                  }}
                >
                  <Text style={{ fontSize: 10, color: colors.primary }}>
                    共识别 {extractedCache.length} 道
                  </Text>
                </View>
              ) : null}
            </View>
            <MathText size={13}>{solution.prompt}</MathText>

            {/* Knowledge tags for first problem */}
            {firstProblem && firstProblem.knowledge.length > 0 ? (
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 4, marginTop: 8 }}>
                {firstProblem.knowledge.map((k, i) => (
                  <View
                    key={i}
                    style={{
                      backgroundColor: colors.pastelLavender,
                      paddingHorizontal: 7,
                      paddingVertical: 2,
                      borderRadius: 6,
                    }}
                  >
                    <Text style={{ fontSize: 10, color: colors.foreground }}>{k}</Text>
                  </View>
                ))}
              </View>
            ) : null}

            {solution.method ? (
              <Text
                style={{
                  marginTop: 8,
                  fontSize: 11,
                  color: colors.primary,
                  fontFamily: "Inter_600SemiBold",
                }}
              >
                解题方法：{solution.method}
              </Text>
            ) : null}
            {solution.chain.length > 0 ? (
              <View style={{ marginTop: 8, gap: 4 }}>
                {solution.chain.map((c, i) => (
                  <Text
                    key={i}
                    style={{ fontSize: 12, color: colors.foreground }}
                  >
                    · {c}
                  </Text>
                ))}
              </View>
            ) : null}
          </View>

          {/* ── 交互动画（第一道题）── */}
          {hasFirstAnimation && firstProblem?.animation ? (
            <InteractiveFigure animation={firstProblem.animation} height={240} />
          ) : null}

          {/* ── 分步解析（逐步展开）── */}
          <View style={{ gap: 10 }}>
            {solution.steps.slice(0, revealed).map((step, idx) => (
              <View
                key={step.id}
                style={[
                  styles.stepCard,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                  },
                ]}
              >
                <View
                  style={[
                    styles.stepBadge,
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
                  <Text style={[styles.stepTitle, { color: colors.foreground }]}>
                    {step.title}
                  </Text>
                  <MathText size={12} style={{ marginTop: 6 }}>
                    {step.detail}
                  </MathText>
                </View>
              </View>
            ))}
          </View>

          {/* ── 加入题库 ── */}
          {revealed >= solution.steps.length && base64 ? (
            <View
              style={[
                styles.metaCard,
                {
                  backgroundColor: colors.pastelMint,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 11,
                  color: colors.mutedForeground,
                  fontFamily: "Inter_600SemiBold",
                  marginBottom: 6,
                }}
              >
                好题收藏
              </Text>
              {savedCount !== null ? (
                <View style={{ gap: 8 }}>
                  <View style={{ flexDirection: "row", gap: 6, alignItems: "center" }}>
                    <Feather name="check-circle" size={16} color="#1f4d34" />
                    <Text style={{ flex: 1, fontSize: 12, color: colors.foreground }}>
                      已加入题库（{savedCount} 道），可以在"题库 → 我的"里随时刷题
                    </Text>
                  </View>
                  {animGenQueue.length > 0 ? (
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 8,
                        backgroundColor: colors.pastelLavender,
                        paddingHorizontal: 10,
                        paddingVertical: 7,
                        borderRadius: 10,
                      }}
                    >
                      <ActivityIndicator size="small" color={colors.primary} />
                      <Text style={{ fontSize: 11, color: colors.foreground, flex: 1 }}>
                        正在为 {animGenQueue.length} 道题生成动画解题…已完成 {animGenDone} 道
                      </Text>
                    </View>
                  ) : animGenDone > 0 ? (
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 6,
                        backgroundColor: colors.pastelMint,
                        paddingHorizontal: 10,
                        paddingVertical: 7,
                        borderRadius: 10,
                      }}
                    >
                      <Feather name="zap" size={13} color="#1f4d34" />
                      <Text style={{ fontSize: 11, color: colors.foreground }}>
                        AI 已为 {animGenDone} 道题生成动画解题，进题库即可查看
                      </Text>
                    </View>
                  ) : null}
                </View>
              ) : (
                <>
                  <Text style={{ fontSize: 12, color: colors.foreground, marginBottom: 8 }}>
                    {extractedCache.length > 1
                      ? `共 ${extractedCache.length} 道题一并收入个人题库，以后能反复练。`
                      : "觉得这道题不错？一键收进个人题库，以后能反复练。"}
                  </Text>
                  <Pressable
                    onPress={() => void saveToBank()}
                    disabled={savingToBank}
                    style={[
                      styles.bankBtn,
                      {
                        backgroundColor: colors.primary,
                        opacity: savingToBank ? 0.6 : 1,
                      },
                    ]}
                  >
                    {savingToBank ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Feather name="bookmark" size={14} color="#fff" />
                    )}
                    <Text style={styles.bankBtnLabel}>
                      {savingToBank
                        ? "入库中…"
                        : extractedCache.length > 1
                          ? `加入我的题库（${extractedCache.length} 道）`
                          : "加入我的题库"}
                    </Text>
                  </Pressable>
                </>
              )}
            </View>
          ) : null}

          {/* ── 变式题 ── */}
          {revealed >= solution.steps.length && solution.variants.length > 0 ? (
            <View
              style={[
                styles.metaCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <Text
                style={{
                  fontSize: 11,
                  color: colors.mutedForeground,
                  fontFamily: "Inter_600SemiBold",
                  marginBottom: 6,
                }}
              >
                变式题
              </Text>
              {solution.variants.map((v, i) => (
                <MathText key={i} size={12} style={{ marginTop: 6 }}>
                  {`${i + 1}. ${v}`}
                </MathText>
              ))}
            </View>
          ) : null}

          {/* ── 其余题目（第 2 道起）── */}
          {extractedCache.length > 1 && revealed >= solution.steps.length ? (
            <View style={{ gap: 8 }}>
              <Text style={[styles.subTitle, { color: colors.foreground }]}>
                其他识别到的题目
              </Text>
              {extractedCache.slice(1).map((p, i) => (
                <ExtraProblemCard
                  key={p.id}
                  problem={p}
                  index={i + 2}
                  colors={colors}
                />
              ))}
            </View>
          ) : null}
        </View>
      ) : null}

      {/* ── 历史记录 ── */}
      {state.photoHistory.length > 0 ? (
        <View style={{ marginTop: 24 }}>
          <Text style={[styles.subTitle, { color: colors.foreground }]}>
            历史记录
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {state.photoHistory.map((h) => (
                <Pressable key={h.id} onPress={() => loadHistory(h)}>
                  <Image
                    source={{ uri: h.preview }}
                    style={styles.historyThumb}
                    contentFit="cover"
                  />
                </Pressable>
              ))}
            </View>
          </ScrollView>
        </View>
      ) : null}
    </ScrollView>
  );
}

type AppState = ReturnType<typeof useAppState>["state"];

const styles = StyleSheet.create({
  title: { fontSize: 24, fontFamily: "Inter_700Bold" },
  subtitle: { fontSize: 12, marginTop: 4 },
  actionsRow: { flexDirection: "row", gap: 12, marginTop: 20 },
  bigAction: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  bigLabel: { fontFamily: "Inter_600SemiBold", fontSize: 13 },
  previewCard: {
    marginTop: 16,
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
    position: "relative",
  },
  previewImage: { width: "100%", height: 220 },
  resetBtn: {
    position: "absolute",
    top: 8,
    right: 8,
    backgroundColor: "rgba(255,255,255,0.85)",
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  loading: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 16,
  },
  loadingText: { fontSize: 12 },
  errorCard: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 12,
  },
  metaCard: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  stepCard: {
    flexDirection: "row",
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  stepBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  stepTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  subTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", marginBottom: 8 },
  historyThumb: { width: 64, height: 64, borderRadius: 12 },
  bankBtn: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 12,
  },
  bankBtnLabel: { color: "#fff", fontSize: 13, fontFamily: "Inter_600SemiBold" },
});
