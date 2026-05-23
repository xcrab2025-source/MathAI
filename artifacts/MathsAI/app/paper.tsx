import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { QuestionCard } from "@/components/QuestionCard";
import { SectionHeader } from "@/components/SectionHeader";
import { PROBLEMS } from "@/data/seed";
import { newId, useAppState } from "@/data/store";
import type { Problem } from "@/data/types";
import { useColors } from "@/hooks/useColors";
import { AiError, generatePaper } from "@/lib/api";

const PRESETS = [
  "出一份函数对称性月考卷,10 道题",
  "组一套向量与三角恒等变换 8 题,难度 0.7",
  "为高一学生组一份基础综合 6 题",
];

export default function PaperScreen() {
  const colors = useColors();
  const { state, update } = useAppState();
  const [prompt, setPrompt] = useState("");
  const [generating, setGenerating] = useState(false);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const haptic = (s: Haptics.ImpactFeedbackStyle): void => {
    if (Platform.OS !== "web") void Haptics.impactAsync(s);
  };

  const lookupProblem = (id: string): Problem | undefined =>
    state.problemBank[id] ?? PROBLEMS.find((x) => x.id === id);

  const generate = async (): Promise<void> => {
    if (!prompt.trim() || generating) return;
    haptic(Haptics.ImpactFeedbackStyle.Medium);
    setGenerating(true);
    setError(null);
    try {
      const problems = await generatePaper(prompt);
      if (problems.length === 0) {
        throw new AiError("AI 未返回题目,请尝试调整描述", 0, false);
      }
      const id = newId("paper");
      const title = prompt.slice(0, 14) + (prompt.length > 14 ? "…" : "");
      const ids = problems.map((p) => p.id);
      const bankAdds: Record<string, Problem> = {};
      for (const p of problems) bankAdds[p.id] = p;
      update((s) => ({
        ...s,
        problemBank: { ...s.problemBank, ...bankAdds },
        papers: [
          {
            id,
            title,
            prompt,
            createdAt: new Date().toISOString(),
            problemIds: ids,
          },
          ...s.papers,
        ].slice(0, 12),
      }));
      setCurrentId(id);
      setPrompt("");
    } catch (err) {
      const msg =
        err instanceof AiError
          ? err.rateLimited
            ? `AI 服务繁忙,请稍后再试 (${err.message})`
            : err.message
          : err instanceof Error
            ? err.message
            : "AI 组卷失败,请稍后再试";
      setError(msg);
    } finally {
      setGenerating(false);
    }
  };

  const current = state.papers.find((p) => p.id === currentId);

  return (
    <KeyboardAwareScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 60 }}
      bottomOffset={20}
    >
      <View style={[styles.banner, { backgroundColor: colors.pastelPink }]}>
        <Text style={[styles.bannerTag, { color: "#7a1d4a" }]}>AI 智能体</Text>
        <Text style={[styles.bannerTitle, { color: colors.foreground }]}>
          智能组卷
        </Text>
        <Text style={{ fontSize: 12, color: colors.foreground, marginTop: 4 }}>
          告诉它科目、章节、题量与难度,30 秒生成一份个性化测试卷
        </Text>
      </View>

      <View
        style={[
          styles.inputCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <TextInput
          value={prompt}
          onChangeText={setPrompt}
          placeholder="例:函数对称性月考卷 10 题,难度 0.75"
          placeholderTextColor={colors.mutedForeground}
          multiline
          style={[
            styles.input,
            {
              borderColor: colors.border,
              backgroundColor: colors.background,
              color: colors.foreground,
            },
          ]}
        />
        <View style={styles.presetRow}>
          {PRESETS.map((p) => (
            <Pressable
              key={p}
              onPress={() => setPrompt(p)}
              style={[
                styles.presetChip,
                { backgroundColor: colors.pastelLavender },
              ]}
            >
              <Text
                numberOfLines={1}
                style={{ fontSize: 10, color: colors.foreground }}
              >
                {p}
              </Text>
            </Pressable>
          ))}
        </View>
        <Pressable
          onPress={() => void generate()}
          disabled={generating || !prompt.trim()}
          style={({ pressed }) => [
            styles.generateBtn,
            {
              backgroundColor: colors.primary,
              opacity: generating || !prompt.trim() ? 0.5 : pressed ? 0.85 : 1,
            },
          ]}
        >
          <Feather name="zap" size={14} color={colors.primaryForeground} />
          <Text style={{ color: colors.primaryForeground, fontSize: 13 }}>
            {generating ? "AI 智能体正在组卷…" : "立即生成"}
          </Text>
        </Pressable>
        {error ? (
          <View
            style={[
              styles.errorRow,
              { backgroundColor: colors.pastelPink },
            ]}
          >
            <Feather name="alert-circle" size={14} color="#7a1d4a" />
            <Text style={{ flex: 1, fontSize: 12, color: colors.foreground }}>
              {error}
            </Text>
          </View>
        ) : null}
      </View>

      {state.papers.length > 0 ? (
        <>
          <SectionHeader title="历史试卷" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {state.papers.map((p) => {
                const active = p.id === currentId;
                return (
                  <Pressable
                    key={p.id}
                    onPress={() => setCurrentId(p.id)}
                    style={[
                      styles.paperCard,
                      {
                        backgroundColor: active
                          ? colors.primary
                          : colors.card,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Feather
                      name="file-text"
                      size={14}
                      color={
                        active ? colors.primaryForeground : colors.foreground
                      }
                    />
                    <Text
                      numberOfLines={1}
                      style={{
                        fontSize: 11,
                        color: active
                          ? colors.primaryForeground
                          : colors.foreground,
                        fontFamily: "Inter_600SemiBold",
                      }}
                    >
                      {p.title}
                    </Text>
                    <Text
                      style={{
                        fontSize: 10,
                        color: active
                          ? "rgba(255,255,255,0.85)"
                          : colors.mutedForeground,
                      }}
                    >
                      {p.problemIds.length} 题
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </>
      ) : null}

      {current ? (
        <>
          <SectionHeader title={current.title} subtitle={current.prompt} />
          <View style={{ gap: 12 }}>
            {current.problemIds.map((pid, i) => {
              const p = lookupProblem(pid);
              if (!p) return null;
              const replaceWith = (replacement: Problem | undefined): void => {
                if (!replacement) return;
                update((s) => ({
                  ...s,
                  problemBank: {
                    ...s.problemBank,
                    [replacement.id]: replacement,
                  },
                  papers: s.papers.map((pp) =>
                    pp.id === current.id
                      ? {
                          ...pp,
                          problemIds: pp.problemIds.map((q, idx) =>
                            idx === i ? replacement.id : q,
                          ),
                        }
                      : pp,
                  ),
                }));
              };
              const allKnown = [
                ...Object.values(state.problemBank),
                ...PROBLEMS,
              ];
              return (
                <QuestionCard
                  key={pid + i}
                  problem={p}
                  index={i + 1}
                  onSimilar={() => {
                    const pool = allKnown.filter(
                      (x) => !current.problemIds.includes(x.id),
                    );
                    replaceWith(pool[i % Math.max(1, pool.length)]);
                  }}
                  onReplaceKnowledge={() => {
                    const pool = allKnown.filter(
                      (x) =>
                        x.id !== p.id &&
                        x.knowledge.some((k) => p.knowledge.includes(k)),
                    );
                    replaceWith(pool[i % Math.max(1, pool.length)]);
                  }}
                  onReplaceFavorite={() => {
                    const pool = allKnown.filter((x) =>
                      state.favorites.includes(x.id),
                    );
                    replaceWith(pool[i % Math.max(1, pool.length)]);
                  }}
                />
              );
            })}
          </View>
        </>
      ) : (
        <View style={[styles.empty, { borderColor: colors.border }]}>
          <Feather name="file-plus" size={20} color={colors.mutedForeground} />
          <Text
            style={{
              color: colors.mutedForeground,
              fontSize: 12,
              marginTop: 6,
            }}
          >
            写下你的需求,让 AI 为你定制专属试卷
          </Text>
        </View>
      )}
    </KeyboardAwareScrollView>
  );
}

const styles = StyleSheet.create({
  banner: { padding: 16, borderRadius: 18 },
  bannerTag: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  bannerTitle: { fontSize: 20, fontFamily: "Inter_700Bold", marginTop: 4 },
  inputCard: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 10,
    fontSize: 14,
    minHeight: 80,
    textAlignVertical: "top",
  },
  presetRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  presetChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  generateBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
  },
  errorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 10,
  },
  paperCard: {
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    minWidth: 140,
    gap: 4,
  },
  empty: {
    padding: 24,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: "dashed",
    alignItems: "center",
  },
});
