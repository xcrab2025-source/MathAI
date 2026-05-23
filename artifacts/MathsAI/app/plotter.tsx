import { Feather } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { Plot2D, Plot3DSurface, type PlotSeries } from "@/components/Plot2D";
import { SectionHeader } from "@/components/SectionHeader";
import { useColors } from "@/hooks/useColors";
import { compile, evalPiecewise, parsePiecewise } from "@/utils/plot";

type Mode = "single" | "piecewise" | "compare" | "surface";

const PRESETS: Record<Mode, string[]> = {
  single: ["sin(x)", "x^2 - 4", "ln(x+3)"],
  piecewise: [
    "f(x)=abs(x-1),x>0;f(x)=-x^2-2x,x<=0",
    "f(x)=sin(x),x>0;f(x)=x,x<=0",
  ],
  compare: ["sin(x) | cos(x)", "x^2 | x^3 | 0.5*x^2"],
  surface: ["sin(x)*cos(y)", "x^2 - y^2", "sin(sqrt(x^2 + y^2))"],
};

export default function PlotterScreen() {
  const colors = useColors();
  const [mode, setMode] = useState<Mode>("single");
  const [expr, setExpr] = useState<string>("sin(x)");
  const [error, setError] = useState<string | null>(null);

  const COLORS = [
    colors.nodeLavender,
    colors.nodeSky,
    colors.nodeMint,
    colors.nodePeach,
    colors.nodePink,
  ];

  const series2D: PlotSeries[] = useMemo(() => {
    setError(null);
    try {
      if (mode === "single") {
        const fn = compile(expr, ["x"]);
        return [{ fn, domain: [-6, 6], color: COLORS[0], label: expr }];
      }
      if (mode === "compare") {
        return expr
          .split("|")
          .map((p) => p.trim())
          .filter(Boolean)
          .map((p, i) => {
            const fn = compile(p, ["x"]);
            return {
              fn,
              domain: [-6, 6] as [number, number],
              color: COLORS[i % COLORS.length],
              label: p,
            };
          });
      }
      if (mode === "piecewise") {
        const parts = parsePiecewise(expr);
        if (parts.length === 0) {
          throw new Error("分段函数格式: f(x)=表达式,条件;f(x)=...");
        }
        return parts.map((p, i) => {
          let dMin = -6;
          let dMax = 6;
          const m = p.condition.match(
            /x\s*(<=|>=|<|>)\s*(-?\d+(?:\.\d+)?)/,
          );
          if (m) {
            const v = Number(m[2]);
            if (m[1].startsWith("<")) dMax = v;
            else dMin = v;
          }
          return {
            fn: (x: number) => evalPiecewise([p], x) ?? Number.NaN,
            domain: [dMin, dMax] as [number, number],
            color: COLORS[i % COLORS.length],
            label: `${p.expr} (${p.condition})`,
          };
        });
      }
      return [];
    } catch (err) {
      setError(err instanceof Error ? err.message : "表达式无法解析");
      return [];
    }
  }, [expr, mode]);

  const surfaceFn = useMemo(() => {
    if (mode !== "surface") return null;
    try {
      const fn = compile(expr, ["x", "y"]);
      setError(null);
      return fn;
    } catch (err) {
      setError(err instanceof Error ? err.message : "表达式无法解析");
      return null;
    }
  }, [mode, expr]);

  return (
    <KeyboardAwareScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 60 }}
      bottomOffset={20}
    >
      <View
        style={[
          styles.banner,
          { backgroundColor: colors.pastelSky },
        ]}
      >
        <Text style={[styles.bannerTag, { color: "#0c2742" }]}>
          函数可视化
        </Text>
        <Text style={[styles.bannerTitle, { color: colors.foreground }]}>
          绘制一切函数
        </Text>
        <Text style={{ fontSize: 11, color: colors.foreground, marginTop: 4 }}>
          支持分段函数 · 多函数对比 · 三维曲面
        </Text>
      </View>

      <View style={styles.tabs}>
        {(
          [
            { id: "single", label: "单函数" },
            { id: "piecewise", label: "分段函数" },
            { id: "compare", label: "多函数对比" },
            { id: "surface", label: "三维曲面" },
          ] as const
        ).map((t) => (
          <Pressable
            key={t.id}
            onPress={() => {
              setMode(t.id);
              setExpr(PRESETS[t.id][0]);
            }}
            style={[
              styles.tab,
              {
                backgroundColor:
                  mode === t.id ? colors.primary : colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            <Text
              style={{
                fontSize: 11,
                color:
                  mode === t.id
                    ? colors.primaryForeground
                    : colors.mutedForeground,
                fontFamily: "Inter_600SemiBold",
              }}
            >
              {t.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <View
        style={[
          styles.inputCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        <Text style={[styles.inputLabel, { color: colors.mutedForeground }]}>
          {mode === "compare"
            ? "用 | 分隔多个函数"
            : mode === "piecewise"
              ? "格式: f(x)=表达式,条件;... (支持 |x|=abs(x))"
              : mode === "surface"
                ? "支持 x、y、sin、cos、sqrt 等"
                : "支持 sin / cos / exp / ln / sqrt / ^"}
        </Text>
        <TextInput
          value={expr}
          onChangeText={setExpr}
          placeholder="输入表达式"
          placeholderTextColor={colors.mutedForeground}
          autoCapitalize="none"
          autoCorrect={false}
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
          {PRESETS[mode].map((p) => (
            <Pressable
              key={p}
              onPress={() => setExpr(p)}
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
      </View>

      <SectionHeader title="图像" />
      <View
        style={[
          styles.chartCard,
          { backgroundColor: colors.card, borderColor: colors.border },
        ]}
      >
        {error ? (
          <View style={styles.errorBox}>
            <Feather name="alert-circle" size={16} color={colors.destructive} />
            <Text style={{ color: colors.destructive, fontSize: 12 }}>
              {error}
            </Text>
          </View>
        ) : mode === "surface" && surfaceFn ? (
          <Plot3DSurface fn={surfaceFn} />
        ) : (
          <Plot2D series={series2D} />
        )}
      </View>

      {!error ? (
        <View
          style={[
            styles.explainCard,
            {
              backgroundColor: colors.pastelLavender + "AA",
              borderColor: colors.nodeLavender,
            },
          ]}
        >
          <Feather name="cpu" size={14} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.explainTitle, { color: colors.foreground }]}>
              AI 解读
            </Text>
            <Text style={{ fontSize: 12, color: colors.foreground, lineHeight: 17 }}>
              {explanationFor(mode, expr)}
            </Text>
          </View>
        </View>
      ) : null}
    </KeyboardAwareScrollView>
  );
}

function explanationFor(mode: Mode, expr: string): string {
  if (mode === "surface") {
    return `你画的是二元函数 z = ${expr},图像是一张三维曲面。颜色越亮代表 z 值越高,可以从颜色变化判断极值与鞍点位置。`;
  }
  if (mode === "piecewise") {
    return `分段函数会按条件逐段绘制。注意每段定义域的端点是否取到,以及左右极限是否衔接,这是判断连续性的关键。`;
  }
  if (mode === "compare") {
    return `多函数对比时,可以观察交点、单调性和增长速度。把 x 轴等距点的函数值代入,可以快速比较谁增长更快。`;
  }
  return `观察 ${expr} 的图像:留意零点、极值与对称性。若图像关于 y 轴对称则函数为偶函数,关于原点对称则为奇函数。`;
}

const styles = StyleSheet.create({
  banner: { padding: 16, borderRadius: 18 },
  bannerTag: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  bannerTitle: { fontSize: 20, fontFamily: "Inter_700Bold", marginTop: 4 },
  tabs: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  tab: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  inputCard: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
  },
  inputLabel: { fontSize: 11 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  presetRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  presetChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    maxWidth: "100%",
  },
  chartCard: {
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
  },
  errorBox: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
    padding: 12,
  },
  explainCard: {
    flexDirection: "row",
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  explainTitle: {
    fontSize: 13,
    fontFamily: "Inter_700Bold",
    marginBottom: 4,
  },
});
