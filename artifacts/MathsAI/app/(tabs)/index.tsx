import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PILLARS, TODAY_DIAGNOSIS } from "@/data/seed";
import { useAppState } from "@/data/store";
import { useColors } from "@/hooks/useColors";

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { state } = useAppState();

  const answeredToday = Object.keys(state.answered).length;
  const correctToday = Object.values(state.answered).filter(
    (a) => a.correct,
  ).length;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{
        paddingTop: insets.top + 12,
        paddingBottom: insets.bottom + 100,
        paddingHorizontal: 16,
      }}
    >
      <View style={styles.header}>
        <View>
          <Text style={[styles.greeting, { color: colors.mutedForeground }]}>
            你好,数学探索者
          </Text>
          <Text style={[styles.title, { color: colors.foreground }]}>
            一诺探数
          </Text>
        </View>
        <View
          style={[
            styles.avatar,
            { backgroundColor: colors.pastelLavender },
          ]}
        >
          <Feather name="cpu" size={20} color={colors.primary} />
        </View>
      </View>

      <LinearGradient
        colors={["#a99cf2", "#7fb8e8"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.heroCard}
      >
        <Text style={styles.heroSubtitle}>一诺探数核心功能</Text>
        <Text style={styles.heroTitle}>诊断 · 思维 · 解题 · 体系</Text>
        <Text style={styles.heroBody}>
          以 AI 为引擎,陪你把每一道题、每一个知识点都摸透。
        </Text>
        <View style={styles.heroStats}>
          <Stat value={`${answeredToday}`} label="今日答题" />
          <Stat value={`${correctToday}`} label="答对" />
          <Stat
            value={`${Math.round((TODAY_DIAGNOSIS.weakPoints[0]?.mastery ?? 0) * 100)}%`}
            label="最薄弱掌握"
          />
        </View>
      </LinearGradient>

      <View style={styles.quickRow}>
        <QuickAction
          icon="camera"
          label="拍照解题"
          color={colors.nodePeach}
          onPress={() => router.push("/photo")}
        />
        <QuickAction
          icon="zap"
          label="今日诊断"
          color={colors.nodeMint}
          onPress={() => router.push("/diagnosis")}
        />
        <QuickAction
          icon="trending-up"
          label="绘制图像"
          color={colors.nodeSky}
          onPress={() => router.push("/plotter")}
        />
        <QuickAction
          icon="file-text"
          label="智能组卷"
          color={colors.nodePink}
          onPress={() => router.push("/paper")}
        />
        <QuickAction
          icon="archive"
          label="真题题库"
          color={colors.nodeLavender}
          onPress={() => router.push("/bank")}
        />
      </View>

      <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
        四大核心
      </Text>
      <View style={{ gap: 12 }}>
        {PILLARS.map((p) => (
          <Pressable
            key={p.id}
            onPress={() => {
              if (p.id === "diagnose") router.push("/diagnosis");
              else if (p.id === "knowledge") router.push("/(tabs)/knowledge");
              else if (p.id === "solve") router.push("/(tabs)/photo");
              else router.push("/topic/t-symmetry");
            }}
            style={({ pressed }) => [
              styles.pillarCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <View
              style={[
                styles.pillarIcon,
                { backgroundColor: p.color + "33" },
              ]}
            >
              <View
                style={[
                  styles.pillarDot,
                  { backgroundColor: p.color },
                ]}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.pillarTitle, { color: colors.foreground }]}>
                {p.title}
              </Text>
              <Text
                style={[styles.pillarBody, { color: colors.mutedForeground }]}
              >
                {p.description}
              </Text>
              <View style={styles.tagRow}>
                {p.items.map((it) => (
                  <View
                    key={it}
                    style={[
                      styles.tag,
                      { backgroundColor: p.color + "1f" },
                    ]}
                  >
                    <Text style={[styles.tagText, { color: colors.foreground }]}>
                      {it}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
            <Feather
              name="chevron-right"
              size={18}
              color={colors.mutedForeground}
            />
          </Pressable>
        ))}
      </View>

      <Text
        style={[styles.sectionTitle, { color: colors.foreground, marginTop: 8 }]}
      >
        今日推荐
      </Text>
      <Pressable
        onPress={() => router.push("/recommend")}
        style={[
          styles.recommendCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <View style={[styles.iconBubble, { backgroundColor: colors.pastelMint }]}>
          <Feather name="message-square" size={16} color={colors.foreground} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.recTitle, { color: colors.foreground }]}>
            个性化题目推荐
          </Text>
          <Text
            numberOfLines={2}
            style={[styles.recBody, { color: colors.mutedForeground }]}
          >
            一句话告诉我你想练什么:"推荐 函数对称性 5 道选择题, 难度 0.8"
          </Text>
        </View>
        <Feather name="arrow-right" size={18} color={colors.primary} />
      </Pressable>
    </ScrollView>
  );
}

function Stat({
  value,
  label,
}: {
  value: string;
  label: string;
}): React.ReactElement {
  return (
    <View style={{ flex: 1 }}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function QuickAction({
  icon,
  label,
  color,
  onPress,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  color: string;
  onPress?: () => void;
}): React.ReactElement {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.quickAction,
        { opacity: pressed ? 0.8 : 1 },
      ]}
    >
      <View style={[styles.quickIcon, { backgroundColor: color + "33" }]}>
        <Feather name={icon} size={22} color={colors.foreground} />
      </View>
      <Text style={[styles.quickLabel, { color: colors.foreground }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  greeting: { fontSize: 12, fontFamily: "Inter_400Regular" },
  title: { fontSize: 28, fontFamily: "Inter_700Bold" },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  heroCard: {
    borderRadius: 24,
    padding: 20,
    marginBottom: 16,
  },
  heroSubtitle: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  heroTitle: {
    color: "#fff",
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    marginTop: 4,
  },
  heroBody: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 12,
    marginTop: 6,
    lineHeight: 18,
  },
  heroStats: {
    flexDirection: "row",
    marginTop: 16,
    backgroundColor: "rgba(255,255,255,0.18)",
    padding: 12,
    borderRadius: 14,
  },
  statValue: {
    color: "#fff",
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  statLabel: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 10,
    marginTop: 2,
  },
  quickRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  quickAction: { alignItems: "center", gap: 6, flex: 1 },
  quickIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  quickLabel: { fontSize: 11, fontFamily: "Inter_500Medium" },
  sectionTitle: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    marginBottom: 10,
  },
  pillarCard: {
    flexDirection: "row",
    gap: 12,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: "flex-start",
  },
  pillarIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  pillarDot: { width: 12, height: 12, borderRadius: 6 },
  pillarTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  pillarBody: { fontSize: 11, marginTop: 4, lineHeight: 16 },
  tagRow: { flexDirection: "row", gap: 4, flexWrap: "wrap", marginTop: 8 },
  tag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  tagText: { fontSize: 10 },
  recommendCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 12,
  },
  iconBubble: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  recTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  recBody: { fontSize: 11, marginTop: 2 },
});
