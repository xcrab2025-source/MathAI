import { StyleSheet, Text, View } from "react-native";
import Svg, { G, Path, Rect, Text as SvgText } from "react-native-svg";

import { useColors } from "@/hooks/useColors";

export function PieChart({
  correct,
  wrong,
  size = 180,
}: {
  correct: number;
  wrong: number;
  size?: number;
}): React.ReactElement {
  const colors = useColors();
  const total = correct + wrong || 1;
  const radius = size / 2 - 8;
  const cx = size / 2;
  const cy = size / 2;

  const correctAngle = (correct / total) * Math.PI * 2;
  const wrongAngle = (wrong / total) * Math.PI * 2;

  const arc = (start: number, end: number, pop = 0): string => {
    const midA = (start + end) / 2;
    const offsetX = Math.cos(midA) * pop;
    const offsetY = Math.sin(midA) * pop;
    const x1 = cx + offsetX + Math.cos(start) * radius;
    const y1 = cy + offsetY + Math.sin(start) * radius;
    const x2 = cx + offsetX + Math.cos(end) * radius;
    const y2 = cy + offsetY + Math.sin(end) * radius;
    const large = end - start > Math.PI ? 1 : 0;
    return `M${cx + offsetX},${cy + offsetY} L${x1},${y1} A${radius},${radius} 0 ${large} 1 ${x2},${y2} Z`;
  };

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        {wrong > 0 && (
          <Path
            d={arc(-Math.PI / 2 + correctAngle, -Math.PI / 2 + correctAngle + wrongAngle)}
            fill={colors.destructive}
          />
        )}
        {correct > 0 && (
          <Path
            d={arc(-Math.PI / 2, -Math.PI / 2 + correctAngle, 8)}
            fill={colors.success}
          />
        )}
        <SvgText
          x={cx}
          y={cy + 4}
          fontSize={12}
          fontWeight="600"
          fill={colors.foreground}
          textAnchor="middle"
        >
          总计 {total} 道
        </SvgText>
      </Svg>
    </View>
  );
}

export function GroupedBarChart({
  data,
  width = 280,
  height = 200,
}: {
  data: { label: string; count: number; difficulty: number }[];
  width?: number;
  height?: number;
}): React.ReactElement {
  const colors = useColors();
  const padL = 28;
  const padR = 28;
  const padT = 16;
  const padB = 28;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const groupW = innerW / data.length;
  const barW = Math.min(22, groupW * 0.32);
  const maxCount = Math.max(1, ...data.map((d) => d.count));

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height}>
        <G>
          {[0, 0.25, 0.5, 0.75, 1].map((t, i) => (
            <Rect
              key={i}
              x={padL}
              y={padT + innerH * (1 - t)}
              width={innerW}
              height={1}
              fill={colors.border}
            />
          ))}
          {data.map((d, i) => {
            const cx = padL + groupW * i + groupW / 2;
            const countH = (d.count / maxCount) * innerH;
            const diffH = d.difficulty * innerH;
            return (
              <G key={d.label}>
                <Rect
                  x={cx - barW - 2}
                  y={padT + innerH - countH}
                  width={barW}
                  height={countH}
                  rx={3}
                  fill={colors.nodeSky}
                />
                <Rect
                  x={cx + 2}
                  y={padT + innerH - diffH}
                  width={barW}
                  height={diffH}
                  rx={3}
                  fill={colors.nodeYellow}
                />
                <SvgText
                  x={cx - barW / 2 - 2}
                  y={padT + innerH - countH - 4}
                  fontSize={9}
                  fill={colors.foreground}
                  textAnchor="middle"
                >
                  {d.count}
                </SvgText>
                <SvgText
                  x={cx + barW / 2 + 2}
                  y={padT + innerH - diffH - 4}
                  fontSize={9}
                  fill={colors.foreground}
                  textAnchor="middle"
                >
                  {d.difficulty.toFixed(2)}
                </SvgText>
                <SvgText
                  x={cx}
                  y={padT + innerH + 16}
                  fontSize={10}
                  fill={colors.mutedForeground}
                  textAnchor="middle"
                >
                  {d.label}
                </SvgText>
              </G>
            );
          })}
        </G>
      </Svg>
      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: colors.nodeSky }]} />
          <Text style={[styles.legendText, { color: colors.mutedForeground }]}>
            题目数量
          </Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: colors.nodeYellow }]} />
          <Text style={[styles.legendText, { color: colors.mutedForeground }]}>
            平均难度
          </Text>
        </View>
      </View>
    </View>
  );
}

export function HeatStrip({
  items,
  width = 320,
  height = 60,
}: {
  items: { name: string; mastery: number }[];
  width?: number;
  height?: number;
}): React.ReactElement {
  const colors = useColors();
  const cellW = (width - 16) / items.length;
  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height}>
        {items.map((it, i) => {
          // mastery 0 = strong red weak; 1 = pale yellow strong
          const t = it.mastery;
          // Interpolate between deep red (#a8324a) and pale (#fff5b8)
          const r = Math.round(168 + (255 - 168) * t);
          const g = Math.round(50 + (245 - 50) * t);
          const b = Math.round(74 + (184 - 74) * t);
          const fill = `rgb(${r},${g},${b})`;
          return (
            <Rect
              key={it.name}
              x={8 + i * cellW}
              y={8}
              width={cellW - 1}
              height={height - 24}
              fill={fill}
              rx={2}
            />
          );
        })}
        <SvgText
          x={width / 2}
          y={height - 4}
          fontSize={9}
          fill={colors.mutedForeground}
          textAnchor="middle"
        >
          知识点掌握度 · 颜色越深代表掌握越薄弱
        </SvgText>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  legend: {
    flexDirection: "row",
    gap: 16,
    justifyContent: "center",
    marginTop: 4,
  },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  dot: { width: 8, height: 8, borderRadius: 2 },
  legendText: { fontSize: 11 },
});
