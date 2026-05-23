import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { MathText } from "@/components/MathText";
import { QuestionCard } from "@/components/QuestionCard";
import { SectionHeader } from "@/components/SectionHeader";
import { PROBLEMS, TOPIC_REPORTS } from "@/data/seed";
import { useColors } from "@/hooks/useColors";

export default function TopicScreen() {
  const colors = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const report =
    TOPIC_REPORTS.find((r) => r.id === id) ?? TOPIC_REPORTS[0];

  const [tab, setTab] = useState<"basic" | "advanced">("basic");
  const [extraIds, setExtraIds] = useState<string[]>([]);

  const list = useMemo(() => {
    const base = tab === "basic" ? report.basic : report.advanced;
    const extras = PROBLEMS.filter((p) => extraIds.includes(p.id));
    return [...base, ...extras];
  }, [tab, report, extraIds]);

  const addSimilar = (sourceId: string): void => {
    const cand = PROBLEMS.find(
      (p) => p.id !== sourceId && !extraIds.includes(p.id),
    );
    if (cand) setExtraIds((s) => [...s, cand.id]);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 60 }}
    >
      <View
        style={[
          styles.banner,
          { backgroundColor: colors.pastelLavender },
        ]}
      >
        <Text style={[styles.bannerTag, { color: colors.primary }]}>
          专题突破
        </Text>
        <Text style={[styles.bannerTitle, { color: colors.foreground }]}>
          {report.title}
        </Text>
        <Text style={[styles.bannerSubtitle, { color: colors.foreground }]}>
          {report.subtitle}
        </Text>
        <Text style={[styles.bannerIntro, { color: colors.mutedForeground }]}>
          {report.intro}
        </Text>
      </View>

      <SectionHeader title="性质组合应用速查表" accent={colors.nodeMint} />
      <View
        style={[
          styles.tableCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <View style={[styles.tableRow, styles.tableHeaderRow]}>
          <Text style={[styles.colCombo, styles.headText, { color: colors.foreground }]}>
            性质组合
          </Text>
          <Text style={[styles.colResult, styles.headText, { color: colors.foreground }]}>
            导出结果
          </Text>
          <Text style={[styles.colScenario, styles.headText, { color: colors.foreground }]}>
            常见情景
          </Text>
        </View>
        {report.propertyTable.map((row, i) => (
          <View
            key={i}
            style={[
              styles.tableRow,
              {
                backgroundColor: i % 2 === 0 ? "transparent" : colors.muted,
                borderTopColor: colors.border,
                borderTopWidth: 1,
              },
            ]}
          >
            <Text style={[styles.colCombo, { color: colors.foreground }]}>
              {row.combo}
            </Text>
            <Text style={[styles.colResult, { color: colors.foreground }]}>
              {row.result}
            </Text>
            <Text style={[styles.colScenario, { color: colors.mutedForeground }]}>
              {row.scenario}
            </Text>
          </View>
        ))}
      </View>

      <SectionHeader title="思维链 · 顿悟点" accent={colors.nodePink} />
      <View
        style={[
          styles.thinkingCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        {report.thinkingChain.map((step, i) => (
          <View key={i} style={styles.chainStep}>
            <View
              style={[
                styles.chainBadge,
                { backgroundColor: colors.nodePink + "33" },
              ]}
            >
              <Text style={{ color: "#7a1d4a", fontFamily: "Inter_700Bold", fontSize: 12 }}>
                步 {i + 1}
              </Text>
            </View>
            <MathText size={12} style={{ flex: 1 }}>
              {step}
            </MathText>
          </View>
        ))}
      </View>

      <SectionHeader title="易错点 · 关键技巧" accent={colors.nodePeach} />
      <View
        style={[
          styles.insightCard,
          { backgroundColor: colors.pastelPeach + "55", borderColor: colors.nodePeach },
        ]}
      >
        {report.insight.map((it, i) => (
          <View key={i} style={styles.bullet}>
            <Feather name="alert-triangle" size={14} color="#a13c0e" />
            <Text style={{ flex: 1, fontSize: 12, color: colors.foreground, lineHeight: 18 }}>
              {it}
            </Text>
          </View>
        ))}
      </View>

      <SectionHeader title="分层练习" accent={colors.primary} />
      <View style={styles.tabs}>
        {(["basic", "advanced"] as const).map((t) => (
          <Pressable
            key={t}
            onPress={() => setTab(t)}
            style={[
              styles.tab,
              {
                backgroundColor:
                  tab === t ? colors.primary : colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            <Text
              style={{
                color:
                  tab === t ? colors.primaryForeground : colors.mutedForeground,
                fontSize: 12,
                fontFamily: "Inter_600SemiBold",
              }}
            >
              {t === "basic" ? "基础题" : "提升题"}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={{ gap: 12 }}>
        {list.map((p, i) => (
          <QuestionCard
            key={p.id + "_" + i}
            problem={p}
            index={i + 1}
            onSimilar={() => addSimilar(p.id)}
            onReplaceKnowledge={() => addSimilar(p.id)}
            onReplaceFavorite={() => addSimilar(p.id)}
          />
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  banner: { padding: 16, borderRadius: 18 },
  bannerTag: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  bannerTitle: { fontSize: 18, fontFamily: "Inter_700Bold", marginTop: 4 },
  bannerSubtitle: { fontSize: 12, marginTop: 2 },
  bannerIntro: { fontSize: 11, marginTop: 8, lineHeight: 17 },
  tableCard: { borderWidth: 1, borderRadius: 14, overflow: "hidden" },
  tableRow: { flexDirection: "row", padding: 8, gap: 6 },
  tableHeaderRow: { backgroundColor: "rgba(107,92,214,0.08)" },
  headText: { fontFamily: "Inter_700Bold" },
  colCombo: { width: 80, fontSize: 11 },
  colResult: { flex: 1, fontSize: 11, lineHeight: 15 },
  colScenario: { width: 90, fontSize: 11, lineHeight: 15 },
  thinkingCard: { padding: 14, borderRadius: 14, borderWidth: 1, gap: 10 },
  chainStep: { flexDirection: "row", gap: 10, alignItems: "flex-start" },
  chainBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  insightCard: { padding: 12, borderRadius: 14, borderWidth: 1, gap: 8 },
  bullet: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  tabs: { flexDirection: "row", gap: 8 },
  tab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
});
