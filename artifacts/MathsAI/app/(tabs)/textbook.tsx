import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { TEXTBOOKS } from "@/data/seed";
import { useAppState } from "@/data/store";
import { useColors } from "@/hooks/useColors";

export default function TextbookScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { state, update } = useAppState();
  const selected =
    TEXTBOOKS.find((t) => t.id === state.selectedTextbookId) ?? TEXTBOOKS[0];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{
        paddingTop: insets.top + 12,
        paddingBottom: insets.bottom + 100,
      }}
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.foreground }]}>
          教材同步教-学-练
        </Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          同步主流教材章节进度,配套 "教 - 学 - 练" 一体化内容
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.editionRow}
      >
        {TEXTBOOKS.map((t) => {
          const active = t.id === selected.id;
          return (
            <Pressable
              key={t.id}
              onPress={() => update({ selectedTextbookId: t.id })}
              style={[
                styles.editionCard,
                {
                  backgroundColor: active ? t.cover + "22" : colors.card,
                  borderColor: active ? t.cover : colors.border,
                },
              ]}
            >
              <View
                style={[styles.editionCover, { backgroundColor: t.cover }]}
              >
                <Text style={styles.editionCoverText}>{t.publisher}</Text>
              </View>
              <Text style={[styles.editionTitle, { color: colors.foreground }]}>
                {t.volume}
              </Text>
              <Text style={[styles.editionGrade, { color: colors.mutedForeground }]}>
                {t.grade}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={{ paddingHorizontal: 16 }}>
        <Text style={[styles.bookTitle, { color: colors.foreground }]}>
          {selected.publisher}{selected.volume}的章节
        </Text>
        <Text
          style={[styles.bookSubtitle, { color: colors.mutedForeground }]}
        >
          点击章节查看思维导图、要点、教案与练习
        </Text>

        <View style={{ gap: 12, marginTop: 12 }}>
          {selected.chapters.map((ch, idx) => (
            <Pressable
              key={ch.id}
              onPress={() => router.push(`/chapter/${ch.id}`)}
              style={({ pressed }) => [
                styles.chapterCard,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <View
                style={[
                  styles.chapterNumber,
                  { backgroundColor: selected.cover + "22" },
                ]}
              >
                <Text
                  style={[styles.chapterNumberText, { color: selected.cover }]}
                >
                  {String(idx + 1).padStart(2, "0")}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={[styles.chapterTitle, { color: colors.foreground }]}
                >
                  {ch.title}
                </Text>
                <Text
                  style={[
                    styles.chapterMeta,
                    { color: colors.mutedForeground },
                  ]}
                >
                  {ch.sections.length} 节 ·{" "}
                  {ch.sections.reduce(
                    (sum, s) => sum + s.lessons.length,
                    0,
                  )}{" "}
                  课时
                </Text>
              </View>
              <Feather
                name="chevron-right"
                size={18}
                color={colors.mutedForeground}
              />
            </Pressable>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, marginBottom: 16 },
  title: { fontSize: 24, fontFamily: "Inter_700Bold" },
  subtitle: { fontSize: 12, marginTop: 4, lineHeight: 18 },
  editionRow: { paddingHorizontal: 12, gap: 10, paddingVertical: 8 },
  editionCard: {
    width: 140,
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    marginHorizontal: 4,
  },
  editionCover: {
    height: 78,
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
    justifyContent: "flex-end",
  },
  editionCoverText: {
    color: "#fff",
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
  },
  editionTitle: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  editionGrade: { fontSize: 10, marginTop: 2 },
  bookTitle: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    marginTop: 12,
  },
  bookSubtitle: { fontSize: 11, marginTop: 4 },
  chapterCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  chapterNumber: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  chapterNumberText: { fontFamily: "Inter_700Bold", fontSize: 14 },
  chapterTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  chapterMeta: { fontSize: 11, marginTop: 2 },
});
