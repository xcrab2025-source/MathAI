import { Feather } from "@expo/vector-icons";
import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PROBLEMS, TODAY_DIAGNOSIS } from "@/data/seed";
import { useAppState } from "@/data/store";
import { useColors } from "@/hooks/useColors";

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { state, update } = useAppState();
  const [keyDraft, setKeyDraft] = useState(state.aiSettings.customOpenaiKey);
  const [keyVisible, setKeyVisible] = useState(false);

  const totalAnswered = Object.keys(state.answered).length;
  const totalCorrect = Object.values(state.answered).filter(
    (a) => a.correct,
  ).length;

  const items: {
    icon: keyof typeof Feather.glyphMap;
    label: string;
    onPress: () => void;
    color: string;
  }[] = [
    {
      icon: "activity",
      label: "今日诊断",
      color: colors.nodeMint,
      onPress: () => router.push("/diagnosis"),
    },
    {
      icon: "edit-3",
      label: "组卷智能体",
      color: colors.nodePink,
      onPress: () => router.push("/paper"),
    },
    {
      icon: "trending-up",
      label: "绘制图像",
      color: colors.nodeSky,
      onPress: () => router.push("/plotter"),
    },
    {
      icon: "message-circle",
      label: "个性化推荐",
      color: colors.nodePeach,
      onPress: () => router.push("/recommend"),
    },
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{
        paddingTop: insets.top + 12,
        paddingBottom: insets.bottom + 100,
        paddingHorizontal: 16,
      }}
    >
      <View style={styles.profileHeader}>
        <View
          style={[
            styles.avatar,
            { backgroundColor: colors.pastelLavender },
          ]}
        >
          <Feather name="user" size={28} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.name, { color: colors.foreground }]}>
            数学探索者
          </Text>
          <Text style={[styles.bio, { color: colors.mutedForeground }]}>
            高一 · 一诺探数同学
          </Text>
        </View>
      </View>

      <View style={styles.statRow}>
        <StatCard
          value={totalAnswered}
          label="累计答题"
          color={colors.pastelMint}
        />
        <StatCard
          value={totalCorrect}
          label="答对"
          color={colors.pastelSky}
        />
        <StatCard
          value={state.favorites.length}
          label="收藏"
          color={colors.pastelPeach}
        />
      </View>

      <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
        快捷工具
      </Text>
      <View style={styles.toolGrid}>
        {items.map((it) => (
          <Pressable
            key={it.label}
            onPress={it.onPress}
            style={({ pressed }) => [
              styles.toolItem,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <View
              style={[
                styles.toolIcon,
                { backgroundColor: it.color + "33" },
              ]}
            >
              <Feather name={it.icon} size={18} color={colors.foreground} />
            </View>
            <Text style={[styles.toolLabel, { color: colors.foreground }]}>
              {it.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
        我的收藏
      </Text>
      {state.favorites.length === 0 ? (
        <View
          style={[
            styles.empty,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <Feather name="star" size={20} color={colors.mutedForeground} />
          <Text style={{ color: colors.mutedForeground, fontSize: 12 }}>
            点击题目左上角五角星即可收藏
          </Text>
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          {state.favorites.map((fid) => {
            const p = PROBLEMS.find((x) => x.id === fid);
            if (!p) return null;
            return (
              <View
                key={fid}
                style={[
                  styles.favoriteItem,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <Feather name="star" size={14} color={colors.warning} />
                <Text
                  numberOfLines={2}
                  style={{ flex: 1, fontSize: 12, color: colors.foreground }}
                >
                  {p.prompt}
                </Text>
              </View>
            );
          })}
        </View>
      )}

      <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
        AI 设置
      </Text>
      <View
        style={[
          styles.weakCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <View style={styles.weakRow}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 13, color: colors.foreground, fontFamily: "Inter_500Medium" }}>
              使用我自己的 OpenAI Key
            </Text>
            <Text style={{ fontSize: 11, color: colors.mutedForeground, marginTop: 2 }}>
              开启后所有 AI 请求改用你填的 key（仅本地保存，不上传服务器）
            </Text>
          </View>
          <Switch
            value={state.aiSettings.useCustomKey}
            onValueChange={(v) =>
              update((s) => ({
                ...s,
                aiSettings: { ...s.aiSettings, useCustomKey: v },
              }))
            }
          />
        </View>
        {state.aiSettings.useCustomKey ? (
          <View style={{ gap: 8 }}>
            <View
              style={{
                flexDirection: "row",
                gap: 6,
                alignItems: "center",
                backgroundColor: colors.background,
                borderColor: colors.border,
                borderWidth: 1,
                borderRadius: 8,
                paddingHorizontal: 10,
              }}
            >
              <TextInput
                value={keyDraft}
                onChangeText={setKeyDraft}
                placeholder="sk-..."
                placeholderTextColor={colors.mutedForeground}
                secureTextEntry={!keyVisible}
                autoCapitalize="none"
                autoCorrect={false}
                style={{
                  flex: 1,
                  fontSize: 12,
                  color: colors.foreground,
                  paddingVertical: 8,
                }}
              />
              <Pressable onPress={() => setKeyVisible((v) => !v)}>
                <Feather
                  name={keyVisible ? "eye-off" : "eye"}
                  size={16}
                  color={colors.mutedForeground}
                />
              </Pressable>
            </View>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Pressable
                onPress={() =>
                  update((s) => ({
                    ...s,
                    aiSettings: { ...s.aiSettings, customOpenaiKey: keyDraft.trim() },
                  }))
                }
                style={{
                  paddingVertical: 8,
                  paddingHorizontal: 14,
                  borderRadius: 8,
                  backgroundColor: colors.primary,
                }}
              >
                <Text style={{ color: "#fff", fontSize: 12, fontFamily: "Inter_500Medium" }}>
                  保存
                </Text>
              </Pressable>
              {state.aiSettings.customOpenaiKey ? (
                <Pressable
                  onPress={() => {
                    setKeyDraft("");
                    update((s) => ({
                      ...s,
                      aiSettings: { ...s.aiSettings, customOpenaiKey: "" },
                    }));
                  }}
                  style={{
                    paddingVertical: 8,
                    paddingHorizontal: 14,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                >
                  <Text style={{ color: colors.foreground, fontSize: 12 }}>清除</Text>
                </Pressable>
              ) : null}
            </View>
            {state.aiSettings.customOpenaiKey ? (
              <Text style={{ fontSize: 11, color: colors.mutedForeground }}>
                已保存：{state.aiSettings.customOpenaiKey.slice(0, 7)}……{state.aiSettings.customOpenaiKey.slice(-4)}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>

      <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
        薄弱点
      </Text>
      <View
        style={[
          styles.weakCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        {TODAY_DIAGNOSIS.weakPoints.slice(0, 4).map((wp, i) => (
          <View key={wp.name} style={styles.weakRow}>
            <Text style={{ fontSize: 12, color: colors.foreground, flex: 1 }}>
              {i + 1}. {wp.name}
            </Text>
            <View style={styles.weakBarBg}>
              <View
                style={[
                  styles.weakBarFill,
                  {
                    width: `${Math.round(wp.mastery * 100)}%`,
                    backgroundColor: colors.warning,
                  },
                ]}
              />
            </View>
            <Text style={{ fontSize: 11, color: colors.mutedForeground }}>
              {Math.round(wp.mastery * 100)}%
            </Text>
          </View>
        ))}
      </View>

      <Text style={[styles.versionText, { color: colors.mutedForeground }]}>
        版本 {Constants.expoConfig?.version ?? "1.0.0"}
      </Text>
    </ScrollView>
  );
}

function StatCard({
  value,
  label,
  color,
}: {
  value: number;
  label: string;
  color: string;
}): React.ReactElement {
  const colors = useColors();
  return (
    <View
      style={[
        styles.statCard,
        { backgroundColor: color },
      ]}
    >
      <Text style={[styles.statValue, { color: colors.foreground }]}>
        {value}
      </Text>
      <Text style={[styles.statLabel, { color: colors.foreground }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  profileHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 18,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  name: { fontSize: 18, fontFamily: "Inter_700Bold" },
  bio: { fontSize: 12, marginTop: 2 },
  statRow: { flexDirection: "row", gap: 8, marginBottom: 18 },
  statCard: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 16,
    alignItems: "center",
  },
  statValue: { fontSize: 20, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 11, marginTop: 2 },
  sectionTitle: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
    marginBottom: 10,
    marginTop: 12,
  },
  toolGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  toolItem: {
    width: "48%",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  toolIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  toolLabel: { fontSize: 12, fontFamily: "Inter_500Medium" },
  empty: {
    flexDirection: "row",
    gap: 10,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  favoriteItem: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  weakCard: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    gap: 8,
  },
  weakRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  weakBarBg: {
    width: 80,
    height: 6,
    backgroundColor: "#f0f0f0",
    borderRadius: 3,
    overflow: "hidden",
  },
  weakBarFill: { height: 6, borderRadius: 3 },
  versionText: {
    textAlign: "center",
    fontSize: 11,
    marginTop: 24,
    marginBottom: 8,
  },
});
