import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { RadialMindMap } from "@/components/MindMap";
import { KNOWLEDGE_GRAPH, KNOWLEDGE_GRAPH_MIDDLE, TOPIC_REPORTS } from "@/data/seed";
import { useColors } from "@/hooks/useColors";

type Level = "middle" | "high";

export default function KnowledgeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [level, setLevel] = useState<Level>("middle");

  const graph = level === "middle" ? KNOWLEDGE_GRAPH_MIDDLE : KNOWLEDGE_GRAPH;
  const centerLabel = level === "middle" ? "初中方法图谱" : "高中方法图谱";

  const [selectedId, setSelectedId] = useState<string>(graph[0].id);

  const selected = useMemo(
    () => graph.find((n) => n.id === selectedId) ?? graph[0],
    [graph, selectedId],
  );

  function switchLevel(l: Level) {
    setLevel(l);
    const g = l === "middle" ? KNOWLEDGE_GRAPH_MIDDLE : KNOWLEDGE_GRAPH;
    setSelectedId(g[0].id);
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{
        paddingTop: insets.top + 12,
        paddingBottom: insets.bottom + 100,
        paddingHorizontal: 16,
      }}
    >
      <Text style={[styles.title, { color: colors.foreground }]}>知识图谱</Text>
      <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
        帮你搭建完整数学知识框架，知识点脉络清晰可见
      </Text>

      {/* 初中 / 高中 切换 */}
      <View style={[styles.toggle, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {(["middle", "high"] as Level[]).map((l) => {
          const active = level === l;
          return (
            <Pressable
              key={l}
              onPress={() => switchLevel(l)}
              style={[
                styles.toggleBtn,
                active && { backgroundColor: colors.primary },
              ]}
            >
              <Text
                style={{
                  fontSize: 13,
                  fontFamily: "Inter_600SemiBold",
                  color: active ? colors.primaryForeground : colors.mutedForeground,
                }}
              >
                {l === "middle" ? "初中" : "高中"}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View
        style={[
          styles.graphCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <RadialMindMap
          key={level}
          center={centerLabel}
          nodes={graph.map((n) => ({
            id: n.id,
            label: n.label,
            color: n.color,
          }))}
          onSelect={setSelectedId}
        />
      </View>

      <View
        style={[
          styles.detailCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <View style={styles.detailHeader}>
          <View
            style={[
              styles.detailDot,
              { backgroundColor: selected.color },
            ]}
          />
          <Text style={[styles.detailTitle, { color: colors.foreground }]}>
            {selected.label}
          </Text>
        </View>
        {selected.description ? (
          <Text style={[styles.detailBody, { color: colors.mutedForeground }]}>
            {selected.description}
          </Text>
        ) : null}

        {selected.related ? (
          <View style={styles.relatedRow}>
            <Text style={[styles.relatedLabel, { color: colors.foreground }]}>
              关联方法
            </Text>
            <View style={styles.relatedChips}>
              {selected.related.map((rid) => {
                const r = graph.find((n) => n.id === rid);
                if (!r) return null;
                return (
                  <Pressable
                    key={rid}
                    onPress={() => setSelectedId(rid)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: r.color + "22",
                        borderColor: r.color,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 11, color: colors.foreground }}>
                      {r.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        <Pressable
          onPress={() => router.push(`/topic/${TOPIC_REPORTS[0].id}`)}
          style={[
            styles.linkBtn,
            { backgroundColor: colors.primary },
          ]}
        >
          <Feather name="book" size={14} color={colors.primaryForeground} />
          <Text style={{ color: colors.primaryForeground, fontSize: 12 }}>
            查看 "经典几何模型" 专题报告
          </Text>
        </Pressable>
      </View>

      <Text style={[styles.subTitle, { color: colors.foreground }]}>
        热门专题
      </Text>
      <View style={{ gap: 10 }}>
        {TOPIC_REPORTS.map((t) => (
          <Pressable
            key={t.id}
            onPress={() => router.push(`/topic/${t.id}`)}
            style={[
              styles.topicCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View
              style={[
                styles.topicAccent,
                { backgroundColor: colors.pastelLavender },
              ]}
            >
              <Feather name="layers" size={16} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.topicTitle, { color: colors.foreground }]}>
                {t.title}
              </Text>
              <Text
                style={[styles.topicSub, { color: colors.mutedForeground }]}
              >
                {t.subtitle}
              </Text>
            </View>
            <Feather
              name="chevron-right"
              size={16}
              color={colors.mutedForeground}
            />
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 24, fontFamily: "Inter_700Bold" },
  subtitle: { fontSize: 12, marginTop: 4 },
  toggle: {
    flexDirection: "row",
    marginTop: 14,
    borderRadius: 14,
    borderWidth: 1,
    padding: 4,
    alignSelf: "flex-start",
    gap: 4,
  },
  toggleBtn: {
    paddingHorizontal: 20,
    paddingVertical: 7,
    borderRadius: 10,
  },
  graphCard: {
    marginTop: 12,
    padding: 8,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: "center",
  },
  detailCard: {
    marginTop: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
  },
  detailHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  detailDot: { width: 10, height: 10, borderRadius: 5 },
  detailTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  detailBody: { fontSize: 12, lineHeight: 18 },
  relatedRow: { marginTop: 4, gap: 6 },
  relatedLabel: { fontSize: 12, fontFamily: "Inter_500Medium" },
  relatedChips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  linkBtn: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    marginTop: 4,
  },
  subTitle: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    marginTop: 16,
    marginBottom: 8,
  },
  topicCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  topicAccent: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  topicTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  topicSub: { fontSize: 11, marginTop: 2 },
});
