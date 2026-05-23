import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { GroupedBarChart, HeatStrip, PieChart } from "@/components/Charts";
import { SectionHeader } from "@/components/SectionHeader";
import { TODAY_DIAGNOSIS } from "@/data/seed";
import { useColors } from "@/hooks/useColors";

export default function DiagnosisScreen() {
  const colors = useColors();
  const router = useRouter();

  const data = TODAY_DIAGNOSIS;
  const correctRate = data.correct / Math.max(1, data.totalAnswered);

  const groupedData = [
    {
      label: "答对题",
      count: data.correct,
      difficulty: data.avgCorrectDifficulty,
    },
    {
      label: "答错题",
      count: data.wrong,
      difficulty: data.avgWrongDifficulty,
    },
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 60 }}
    >
      <View
        style={[
          styles.banner,
          { backgroundColor: colors.pastelMint },
        ]}
      >
        <Text style={[styles.bannerTag, { color: "#1e6b48" }]}>
          {data.date}
        </Text>
        <Text style={[styles.bannerTitle, { color: colors.foreground }]}>
          今日诊断报告
        </Text>
        <Text style={[styles.bannerSub, { color: colors.foreground }]}>
          答题数 {data.totalAnswered} 道 · 正确率{" "}
          {Math.round(correctRate * 100)}%
        </Text>
      </View>

      <SectionHeader title="正确率扇形" subtitle="答错题分难度对比" />
      <View
        style={[
          styles.chartCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <View style={styles.chartRow}>
          <PieChart correct={data.correct} wrong={data.wrong} />
          <View style={styles.legendCol}>
            <View style={styles.legendItem}>
              <View
                style={[styles.legendDot, { backgroundColor: colors.success }]}
              />
              <Text style={{ fontSize: 12, color: colors.foreground }}>
                答对 {data.correct} 道
              </Text>
            </View>
            <View style={styles.legendItem}>
              <View
                style={[
                  styles.legendDot,
                  { backgroundColor: colors.destructive },
                ]}
              />
              <Text style={{ fontSize: 12, color: colors.foreground }}>
                答错 {data.wrong} 道
              </Text>
            </View>
            <View style={styles.legendItem}>
              <Feather name="trending-up" size={14} color={colors.primary} />
              <Text style={{ fontSize: 11, color: colors.mutedForeground }}>
                平均难度 {data.avgWrongDifficulty.toFixed(2)}
              </Text>
            </View>
          </View>
        </View>
      </View>

      <SectionHeader title="题目数量与平均难度" />
      <View
        style={[
          styles.chartCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <GroupedBarChart data={groupedData} />
      </View>

      <SectionHeader title="知识点掌握热力图" subtitle="颜色越深代表掌握越薄弱" />
      <View
        style={[
          styles.chartCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <HeatStrip items={data.weakPoints} />
        <View style={{ marginTop: 8, gap: 4 }}>
          {data.weakPoints.slice(0, 3).map((wp, i) => (
            <View key={wp.name} style={styles.weakRow}>
              <Text style={{ fontSize: 12, color: colors.foreground, flex: 1 }}>
                {i + 1}. {wp.name}
              </Text>
              <Text style={{ fontSize: 12, color: colors.warning }}>
                掌握度 {Math.round(wp.mastery * 100)}%
              </Text>
            </View>
          ))}
        </View>
      </View>

      <SectionHeader title="个性化学习建议" />
      <View
        style={[
          styles.suggestionCard,
          { backgroundColor: colors.pastelLavender + "AA", borderColor: colors.nodeLavender },
        ]}
      >
        <Feather name="cpu" size={16} color={colors.primary} />
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={[styles.suggestTitle, { color: colors.foreground }]}>
            针对你的薄弱点
          </Text>
          <Text style={{ fontSize: 12, color: colors.foreground, lineHeight: 17 }}>
            建议先用 10 分钟复习 "数形结合法" 与 "奇函数性质",再进入对称性专题做 5 道分层题。
          </Text>
          <Pressable
            onPress={() => router.push("/topic/t-symmetry")}
            style={[
              styles.suggestBtn,
              { backgroundColor: colors.primary },
            ]}
          >
            <Text style={{ color: colors.primaryForeground, fontSize: 12 }}>
              前往专题突破
            </Text>
          </Pressable>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  banner: { padding: 16, borderRadius: 18 },
  bannerTag: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  bannerTitle: { fontSize: 20, fontFamily: "Inter_700Bold", marginTop: 4 },
  bannerSub: { fontSize: 12, marginTop: 2 },
  chartCard: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
  },
  chartRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    width: "100%",
  },
  legendCol: { flex: 1, gap: 8 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
  weakRow: { flexDirection: "row", alignItems: "center" },
  suggestionCard: {
    flexDirection: "row",
    gap: 10,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  suggestTitle: { fontSize: 13, fontFamily: "Inter_700Bold" },
  suggestBtn: {
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    marginTop: 4,
  },
});
