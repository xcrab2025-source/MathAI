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
import { AiError, recommendProblems } from "@/lib/api";

const QUICK_PROMPTS = [
  "推荐 3 道函数对称性选择题",
  "我刚学了均值不等式,出 2 道难度 0.6 的练习",
  "给我一些参数分离的提升题",
];

export default function RecommendScreen() {
  const colors = useColors();
  const { state, update } = useAppState();
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const haptic = (s: Haptics.ImpactFeedbackStyle): void => {
    if (Platform.OS !== "web") void Haptics.impactAsync(s);
  };

  const lookupProblem = (id: string): Problem | undefined =>
    state.problemBank[id] ?? PROBLEMS.find((x) => x.id === id);

  const submit = async (): Promise<void> => {
    if (!prompt.trim() || loading) return;
    haptic(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true);
    setError(null);
    try {
      const problems = await recommendProblems(prompt);
      if (problems.length === 0) {
        throw new AiError("AI 未返回题目,请尝试调整描述", 0, false);
      }
      const id = newId("rec");
      const ids = problems.map((p) => p.id);
      const bankAdds: Record<string, Problem> = {};
      for (const p of problems) bankAdds[p.id] = p;
      update((s) => ({
        ...s,
        problemBank: { ...s.problemBank, ...bankAdds },
        recommendations: [
          {
            id,
            prompt,
            createdAt: new Date().toISOString(),
            problemIds: ids,
          },
          ...s.recommendations,
        ].slice(0, 10),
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
            : "AI 推荐失败,请稍后再试";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const current = state.recommendations.find((r) => r.id === currentId);

  return (
    <KeyboardAwareScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 60 }}
      bottomOffset={20}
    >
      <View style={[styles.banner, { backgroundColor: colors.pastelPeach }]}>
        <Text style={[styles.bannerTag, { color: "#7a4f1f" }]}>AI 推荐</Text>
        <Text style={[styles.bannerTitle, { color: colors.foreground }]}>
          一句话个性化推题
        </Text>
        <Text style={{ fontSize: 12, color: colors.foreground, marginTop: 4 }}>
          只需告诉 AI 你想练什么,就能立刻得到对症下药的题目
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
          placeholder="例:推荐 3 道函数对称性提升题"
          placeholderTextColor={colors.mutedForeground}
          style={[
            styles.input,
            {
              borderColor: colors.border,
              backgroundColor: colors.background,
              color: colors.foreground,
            },
          ]}
        />
        <View style={styles.chipRow}>
          {QUICK_PROMPTS.map((q) => (
            <Pressable
              key={q}
              onPress={() => setPrompt(q)}
              style={[styles.chip, { backgroundColor: colors.pastelMint }]}
            >
              <Text style={{ fontSize: 11, color: colors.foreground }}>
                {q}
              </Text>
            </Pressable>
          ))}
        </View>
        <Pressable
          onPress={() => void submit()}
          disabled={loading || !prompt.trim()}
          style={({ pressed }) => [
            styles.submitBtn,
            {
              backgroundColor: colors.primary,
              opacity: loading || !prompt.trim() ? 0.5 : pressed ? 0.85 : 1,
            },
          ]}
        >
          <Feather name="send" size={14} color={colors.primaryForeground} />
          <Text style={{ color: colors.primaryForeground, fontSize: 13 }}>
            {loading ? "AI 正在筛题…" : "推荐题目"}
          </Text>
        </Pressable>
        {error ? (
          <View style={[styles.errorRow, { backgroundColor: colors.pastelPink }]}>
            <Feather name="alert-circle" size={14} color="#7a1d4a" />
            <Text style={{ flex: 1, fontSize: 12, color: colors.foreground }}>
              {error}
            </Text>
          </View>
        ) : null}
      </View>

      {current ? (
        <>
          <SectionHeader title="推荐结果" subtitle={current.prompt} />
          <View style={{ gap: 12 }}>
            {current.problemIds.map((pid, i) => {
              const p = lookupProblem(pid);
              if (!p) return null;
              return <QuestionCard key={pid + i} problem={p} index={i + 1} />;
            })}
          </View>
        </>
      ) : (
        <View style={[styles.empty, { borderColor: colors.border }]}>
          <Feather
            name="message-square"
            size={20}
            color={colors.mutedForeground}
          />
          <Text
            style={{
              color: colors.mutedForeground,
              fontSize: 12,
              marginTop: 6,
            }}
          >
            写下你的练习需求,试试看让 AI 帮你挑题
          </Text>
        </View>
      )}

      {state.recommendations.length > 0 ? (
        <>
          <SectionHeader title="历史推荐" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {state.recommendations.map((r) => {
                const active = r.id === currentId;
                return (
                  <Pressable
                    key={r.id}
                    onPress={() => setCurrentId(r.id)}
                    style={[
                      styles.recCard,
                      {
                        backgroundColor: active ? colors.primary : colors.card,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text
                      numberOfLines={2}
                      style={{
                        fontSize: 11,
                        color: active
                          ? colors.primaryForeground
                          : colors.foreground,
                        fontFamily: "Inter_500Medium",
                      }}
                    >
                      {r.prompt}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </>
      ) : null}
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
    paddingVertical: 10,
    fontSize: 14,
  },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  submitBtn: {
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
  empty: {
    padding: 24,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: "dashed",
    alignItems: "center",
  },
  recCard: {
    width: 180,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
});
