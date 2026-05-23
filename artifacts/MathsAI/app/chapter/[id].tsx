import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { HorizontalMindMap } from "@/components/MindMap";
import { SectionHeader } from "@/components/SectionHeader";
import { TEXTBOOKS } from "@/data/seed";
import { useColors } from "@/hooks/useColors";

export default function ChapterScreen() {
  const colors = useColors();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const chapter = useMemo(() => {
    for (const tb of TEXTBOOKS) {
      const ch = tb.chapters.find((c) => c.id === id);
      if (ch) return { ch, tb };
    }
    return null;
  }, [id]);

  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(
    chapter?.ch.sections[0]?.id ?? null,
  );

  if (!chapter) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.background,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text style={{ color: colors.mutedForeground }}>章节内容暂未上线</Text>
      </View>
    );
  }

  const branches = chapter.ch.sections.map((s, i) => ({
    id: s.id,
    label: s.title,
    color: [
      colors.nodeLavender,
      colors.nodeSky,
      colors.nodeMint,
      colors.nodePeach,
      colors.nodePink,
      colors.nodeYellow,
    ][i % 6],
    side: (i % 2 === 0 ? "left" : "right") as "left" | "right",
  }));

  const selectedSection = chapter.ch.sections.find(
    (s) => s.id === selectedSectionId,
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 60 }}
    >
      <View
        style={[
          styles.headerCard,
          { backgroundColor: chapter.tb.cover + "20" },
        ]}
      >
        <Text style={[styles.publisher, { color: colors.mutedForeground }]}>
          {chapter.tb.publisher} · {chapter.tb.volume}
        </Text>
        <Text style={[styles.chapterTitle, { color: colors.foreground }]}>
          {chapter.ch.title}
        </Text>
      </View>

      <SectionHeader title="章节思维导图" subtitle="点击节点查看本节内容" />
      <View
        style={[
          styles.mindMapCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <HorizontalMindMap
          center={chapter.ch.title.split(" ")[0]}
          branches={branches}
          onSelect={setSelectedSectionId}
        />
      </View>

      <SectionHeader title="知识要点" />
      {selectedSection ? (
        <View
          style={[
            styles.lessonCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
            {selectedSection.title}
          </Text>
          {selectedSection.lessons.map((l) => (
            <View key={l.id} style={styles.lesson}>
              <Text style={[styles.lessonTitle, { color: colors.primary }]}>
                {l.title}
              </Text>
              {l.keyPoints.map((kp, i) => (
                <View key={i} style={styles.bullet}>
                  <View
                    style={[
                      styles.bulletDot,
                      { backgroundColor: colors.nodeMint },
                    ]}
                  />
                  <Text
                    style={{
                      fontSize: 12,
                      color: colors.foreground,
                      flex: 1,
                      lineHeight: 18,
                    }}
                  >
                    {kp}
                  </Text>
                </View>
              ))}
              <View
                style={[
                  styles.exampleBox,
                  { backgroundColor: colors.pastelYellow + "55" },
                ]}
              >
                <Text style={styles.exampleLabel}>例题</Text>
                <Text style={{ fontSize: 12, color: colors.foreground }}>
                  {l.example}
                </Text>
              </View>
              <Pressable
                onPress={() => router.push("/topic/t-symmetry")}
                style={[
                  styles.practiceBtn,
                  { borderColor: colors.primary },
                ]}
              >
                <Feather
                  name="play-circle"
                  size={14}
                  color={colors.primary}
                />
                <Text style={{ color: colors.primary, fontSize: 12 }}>
                  开始 {l.practiceCount} 道分层练习
                </Text>
              </Pressable>
            </View>
          ))}
          {selectedSection.lessons.length === 0 ? (
            <Text
              style={{
                color: colors.mutedForeground,
                fontSize: 12,
                textAlign: "center",
                paddingVertical: 24,
              }}
            >
              本节内容编辑中…
            </Text>
          ) : null}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  headerCard: {
    padding: 16,
    borderRadius: 16,
  },
  publisher: { fontSize: 11 },
  chapterTitle: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    marginTop: 4,
  },
  mindMapCard: {
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
  },
  lessonCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 16,
  },
  sectionTitle: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
  },
  lesson: { gap: 8 },
  lessonTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  bullet: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  bulletDot: { width: 6, height: 6, borderRadius: 3, marginTop: 6 },
  exampleBox: { padding: 10, borderRadius: 10, gap: 4 },
  exampleLabel: { fontSize: 10, color: "#7a4f1f", fontFamily: "Inter_700Bold" },
  practiceBtn: {
    flexDirection: "row",
    alignSelf: "flex-start",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
});
