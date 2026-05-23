import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { useColors } from "@/hooks/useColors";
import type { Problem } from "@/data/types";
import { useAppState } from "@/data/store";
import { getStoryScene, hasStoryScene } from "@/lib/scenes";

import { InteractiveFigure, isValidAnimation } from "./InteractiveFigure";
import { MathText } from "./MathText";
import { ProblemFigure } from "./ProblemFigure";
import { StarRating } from "./StarRating";

export function QuestionCard({
  problem,
  index,
  onSimilar,
  onReplaceKnowledge,
  onReplaceFavorite,
}: {
  problem: Problem;
  index: number;
  onSimilar?: () => void;
  onReplaceKnowledge?: () => void;
  onReplaceFavorite?: () => void;
}): React.ReactElement {
  const colors = useColors();
  const { state, update } = useAppState();
  const [showAnswer, setShowAnswer] = useState(false);
  const [showTeacher, setShowTeacher] = useState(false);
  const [picked, setPicked] = useState<string | null>(
    state.answered[problem.id]?.choice ?? null,
  );
  const [draft, setDraft] = useState<string>(
    state.answered[problem.id]?.choice ?? "",
  );
  const submitted = state.answered[problem.id];
  const hasOptions = !!problem.options;
  const isFavorite = state.favorites.includes(problem.id);

  const builtinAnim = isValidAnimation(problem.animation) ? problem.animation : null;
  const storyScene = !builtinAnim && hasStoryScene(problem.archetype)
    ? getStoryScene(problem.archetype) : null;
  const effectiveAnimation = builtinAnim ?? storyScene ?? undefined;
  const usingStory = !builtinAnim && storyScene !== null;

  const handleHaptic = (style: Haptics.ImpactFeedbackStyle): void => {
    if (Platform.OS !== "web") void Haptics.impactAsync(style);
  };

  const submit = (): void => {
    let answerText: string;
    let correct: boolean;
    if (hasOptions) {
      if (!picked) return;
      answerText = picked;
      correct = picked.trim().charAt(0) === problem.answer;
    } else {
      const trimmed = draft.trim();
      if (!trimmed) return;
      answerText = trimmed;
      correct =
        trimmed.replace(/\s+/g, "") ===
        problem.answer.replace(/\s+/g, "");
    }
    handleHaptic(
      correct
        ? Haptics.ImpactFeedbackStyle.Light
        : Haptics.ImpactFeedbackStyle.Heavy,
    );
    update((s) => ({
      ...s,
      answered: {
        ...s.answered,
        [problem.id]: { correct, choice: answerText },
      },
    }));
    setShowAnswer(true);
  };

  const toggleFavorite = (): void => {
    handleHaptic(Haptics.ImpactFeedbackStyle.Light);
    update((s) => ({
      ...s,
      favorites: isFavorite
        ? s.favorites.filter((id) => id !== problem.id)
        : [...s.favorites, problem.id],
    }));
  };

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Pressable onPress={toggleFavorite} hitSlop={6}>
            <Feather
              name="star"
              size={16}
              color={isFavorite ? colors.warning : colors.mutedForeground}
            />
          </Pressable>
          <Text style={[styles.index, { color: colors.foreground }]}>
            {index}.
          </Text>
          <View
            style={[
              styles.typeChip,
              { backgroundColor: colors.secondary },
            ]}
          >
            <Text style={{ fontSize: 10, color: colors.secondaryForeground }}>
              {problem.type}
            </Text>
          </View>
          <StarRating difficulty={problem.difficulty} />
        </View>
      </View>

      <MathText size={13}>{problem.prompt}</MathText>

      {usingStory ? (
        <View
          style={{
            paddingVertical: 7,
            paddingHorizontal: 10,
            borderRadius: 8,
            backgroundColor: "rgba(245,158,11,0.12)",
            borderWidth: 1,
            borderColor: "rgba(245,158,11,0.40)",
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
          }}
        >
          <Text style={{ fontSize: 15 }}>🎭</Text>
          <Text style={{ flex: 1, fontSize: 11, color: colors.foreground, lineHeight: 16 }}>
            {`故事模式：把「${problem.archetype}」模型变成小漫画，拖动滑块可看完整剧情`}
          </Text>
        </View>
      ) : null}

      {effectiveAnimation ? (
        <InteractiveFigure animation={effectiveAnimation} />
      ) : problem.figureSvg ? (
        <ProblemFigure svg={problem.figureSvg} />
      ) : null}

      {!hasOptions ? (
        <View>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            editable={!submitted}
            placeholder={
              problem.type === "填空"
                ? "在此输入答案"
                : "在此写下你的解题过程或答案"
            }
            placeholderTextColor={colors.mutedForeground}
            multiline={problem.type !== "填空"}
            style={[
              styles.answerInput,
              {
                borderColor: submitted
                  ? submitted.correct
                    ? colors.success
                    : colors.destructive
                  : colors.border,
                backgroundColor: colors.background,
                color: colors.foreground,
                minHeight: problem.type === "填空" ? 40 : 80,
                textAlignVertical:
                  problem.type === "填空" ? "center" : "top",
              },
            ]}
          />
          {submitted ? (
            <Text
              style={{
                marginTop: 6,
                fontSize: 11,
                color: submitted.correct ? colors.success : colors.destructive,
              }}
            >
              {submitted.correct ? "答案匹配 ✓" : "与参考答案不一致,看看下面的解析"}
            </Text>
          ) : null}
        </View>
      ) : null}

      {problem.options ? (
        <View style={styles.options}>
          {problem.options.map((opt) => {
            const letter = opt.trim().charAt(0);
            const isPicked = picked === opt;
            const isAnswer = submitted && letter === problem.answer;
            const wasWrong =
              submitted && isPicked && letter !== problem.answer;
            return (
              <Pressable
                key={opt}
                onPress={() => !submitted && setPicked(opt)}
                style={[
                  styles.option,
                  {
                    borderColor: isAnswer
                      ? colors.success
                      : wasWrong
                        ? colors.destructive
                        : isPicked
                          ? colors.primary
                          : colors.border,
                    backgroundColor: isAnswer
                      ? colors.success + "18"
                      : wasWrong
                        ? colors.destructive + "18"
                        : isPicked
                          ? colors.primary + "10"
                          : colors.background,
                  },
                ]}
              >
                <MathText size={13} style={{ flex: 1 }}>
                  {opt}
                </MathText>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <View style={styles.actions}>
        {!submitted ? (
          <ActionButton
            icon="send"
            label="提交答案"
            tone="primary"
            onPress={submit}
            disabled={hasOptions ? !picked : !draft.trim()}
          />
        ) : (
          <ActionButton
            icon="eye"
            label={showAnswer ? "隐藏答案" : "查看答案"}
            tone="primary"
            onPress={() => setShowAnswer((s) => !s)}
          />
        )}
        <ActionButton
          icon="user"
          label="老师讲解"
          tone="accent"
          onPress={() => setShowTeacher((s) => !s)}
        />
        <ActionButton
          icon="refresh-cw"
          label="相似题"
          tone="mint"
          onPress={() => {
            handleHaptic(Haptics.ImpactFeedbackStyle.Light);
            onSimilar?.();
          }}
        />
        {onReplaceKnowledge ? (
          <ActionButton
            icon="grid"
            label="知识点替换"
            tone="sky"
            onPress={onReplaceKnowledge}
          />
        ) : null}
        {onReplaceFavorite ? (
          <ActionButton
            icon="star"
            label="收藏本替换"
            tone="peach"
            onPress={onReplaceFavorite}
          />
        ) : null}
      </View>

      {showAnswer ? (
        <View
          style={[
            styles.reveal,
            { backgroundColor: colors.pastelMint, borderColor: colors.nodeMint },
          ]}
        >
          <Text style={[styles.revealTitle, { color: colors.foreground }]}>
            参考答案
          </Text>
          <MathText size={12} style={{ marginTop: 4 }}>
            {problem.answer}
          </MathText>
          <MathText size={12} style={{ marginTop: 6 }}>
            {problem.explanation}
          </MathText>
        </View>
      ) : null}

      {showTeacher ? (
        <View
          style={[
            styles.reveal,
            { backgroundColor: colors.pastelLavender, borderColor: colors.nodeLavender },
          ]}
        >
          <Text style={[styles.revealTitle, { color: colors.foreground }]}>
            老师讲解
          </Text>
          <MathText size={12} style={{ marginTop: 6 }}>
            {problem.teacherNote}
          </MathText>
        </View>
      ) : null}
    </View>
  );
}

function ActionButton({
  icon,
  label,
  onPress,
  disabled,
  tone,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  onPress?: () => void;
  disabled?: boolean;
  tone: "primary" | "accent" | "mint" | "sky" | "peach";
}): React.ReactElement {
  const colors = useColors();
  const tones = {
    primary: { bg: colors.primary, fg: colors.primaryForeground },
    accent: { bg: colors.nodePeach, fg: "#3a2210" },
    mint: { bg: colors.nodeMint, fg: "#143524" },
    sky: { bg: colors.nodeSky, fg: "#0c2742" },
    peach: { bg: colors.nodePink, fg: "#3a1226" },
  } as const;
  const t = tones[tone];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.actionBtn,
        {
          backgroundColor: t.bg,
          opacity: disabled ? 0.4 : pressed ? 0.85 : 1,
        },
      ]}
    >
      <Feather name={icon} size={11} color={t.fg} />
      <Text style={[styles.actionLabel, { color: t.fg }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
  },
  header: { flexDirection: "row", justifyContent: "space-between" },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 6 },
  index: { fontSize: 13, fontWeight: "600" },
  typeChip: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  options: { gap: 6 },
  option: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  actionLabel: { fontSize: 11, fontWeight: "600" },
  reveal: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  revealTitle: { fontSize: 12, fontWeight: "700" },
  answerInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
  },
});
