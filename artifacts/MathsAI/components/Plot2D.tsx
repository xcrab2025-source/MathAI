import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, G, Line, Path, Text as SvgText } from "react-native-svg";

import { useColors } from "@/hooks/useColors";

export type PlotSeries = {
  fn: (x: number) => number;
  domain: [number, number];
  color: string;
  label?: string;
};

export function Plot2D({
  series,
  xRange = [-6, 6],
  yRange,
  width = 320,
  height = 220,
}: {
  series: PlotSeries[];
  xRange?: [number, number];
  yRange?: [number, number];
  width?: number;
  height?: number;
}): React.ReactElement {
  const colors = useColors();
  const padL = 24;
  const padR = 12;
  const padT = 12;
  const padB = 24;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  // Sample
  const samples = series.map((s) => {
    const pts: { x: number; y: number }[] = [];
    const N = 120;
    for (let i = 0; i <= N; i++) {
      const x = s.domain[0] + ((s.domain[1] - s.domain[0]) * i) / N;
      try {
        const y = s.fn(x);
        if (Number.isFinite(y)) pts.push({ x, y });
      } catch {
        // skip
      }
    }
    return pts;
  });

  let yMin = Number.POSITIVE_INFINITY;
  let yMax = Number.NEGATIVE_INFINITY;
  if (yRange) {
    [yMin, yMax] = yRange;
  } else {
    for (const pts of samples) {
      for (const p of pts) {
        if (p.y < yMin) yMin = p.y;
        if (p.y > yMax) yMax = p.y;
      }
    }
    if (!Number.isFinite(yMin)) yMin = -5;
    if (!Number.isFinite(yMax)) yMax = 5;
    const pad = Math.max(0.5, (yMax - yMin) * 0.15);
    yMin -= pad;
    yMax += pad;
  }

  const xToPx = (x: number): number =>
    padL + ((x - xRange[0]) / (xRange[1] - xRange[0])) * innerW;
  const yToPx = (y: number): number =>
    padT + (1 - (y - yMin) / (yMax - yMin)) * innerH;

  const x0px = xToPx(0);
  const y0px = yToPx(0);

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height}>
        <G>
          {/* axes */}
          {y0px >= padT && y0px <= padT + innerH ? (
            <Line
              x1={padL}
              y1={y0px}
              x2={padL + innerW}
              y2={y0px}
              stroke={colors.border}
              strokeWidth={1}
            />
          ) : null}
          {x0px >= padL && x0px <= padL + innerW ? (
            <Line
              x1={x0px}
              y1={padT}
              x2={x0px}
              y2={padT + innerH}
              stroke={colors.border}
              strokeWidth={1}
            />
          ) : null}
          {/* gridlines */}
          {[-4, -2, 2, 4].map((t) => (
            <Line
              key={`v${t}`}
              x1={xToPx(t)}
              y1={padT}
              x2={xToPx(t)}
              y2={padT + innerH}
              stroke={colors.border}
              strokeWidth={0.5}
              strokeDasharray="3,3"
            />
          ))}
          {samples.map((pts, i) => {
            if (pts.length < 2) return null;
            const d = pts
              .map((p, idx) => {
                const x = xToPx(p.x);
                const y = yToPx(p.y);
                return `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
              })
              .join(" ");
            return (
              <Path
                key={i}
                d={d}
                stroke={series[i].color}
                strokeWidth={2}
                fill="none"
              />
            );
          })}
          <Circle cx={x0px} cy={y0px} r={2} fill={colors.foreground} />
          <SvgText
            x={padL + 4}
            y={padT + 12}
            fontSize={9}
            fill={colors.mutedForeground}
          >
            y
          </SvgText>
          <SvgText
            x={padL + innerW - 8}
            y={y0px - 4}
            fontSize={9}
            fill={colors.mutedForeground}
          >
            x
          </SvgText>
        </G>
      </Svg>
      <View style={styles.legend}>
        {series.map((s, i) => (
          <View key={i} style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: s.color }]} />
            <Text style={[styles.label, { color: colors.mutedForeground }]}>
              {s.label ?? `f${i + 1}(x)`}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/**
 * Pseudo-3D surface plot rendered with simple isometric projection of a grid mesh.
 */
export function Plot3DSurface({
  fn,
  xRange = [-3, 3],
  yRange = [-3, 3],
  width = 320,
  height = 240,
}: {
  fn: (x: number, y: number) => number;
  xRange?: [number, number];
  yRange?: [number, number];
  width?: number;
  height?: number;
}): React.ReactElement {
  const colors = useColors();
  const N = 18;
  const points: { x: number; y: number; z: number }[][] = [];
  let zMin = Number.POSITIVE_INFINITY;
  let zMax = Number.NEGATIVE_INFINITY;
  for (let i = 0; i <= N; i++) {
    const row: { x: number; y: number; z: number }[] = [];
    for (let j = 0; j <= N; j++) {
      const x = xRange[0] + ((xRange[1] - xRange[0]) * i) / N;
      const y = yRange[0] + ((yRange[1] - yRange[0]) * j) / N;
      let z = 0;
      try {
        z = fn(x, y);
      } catch {
        z = 0;
      }
      if (!Number.isFinite(z)) z = 0;
      if (z < zMin) zMin = z;
      if (z > zMax) zMax = z;
      row.push({ x, y, z });
    }
    points.push(row);
  }
  if (!Number.isFinite(zMin)) zMin = -1;
  if (!Number.isFinite(zMax)) zMax = 1;
  const zRange = zMax - zMin || 1;

  // Isometric projection
  const scale = Math.min(width, height) * 0.6;
  const cx = width / 2;
  const cy = height * 0.62;
  const project = (
    x: number,
    y: number,
    z: number,
  ): { px: number; py: number } => {
    const nx = (x - (xRange[0] + xRange[1]) / 2) / (xRange[1] - xRange[0]);
    const ny = (y - (yRange[0] + yRange[1]) / 2) / (yRange[1] - yRange[0]);
    const nz = (z - zMin) / zRange - 0.5;
    const px = cx + (nx - ny) * scale * 0.55;
    const py = cy - nz * scale * 0.6 + (nx + ny) * scale * 0.18;
    return { px, py };
  };

  const colorFor = (z: number): string => {
    const t = (z - zMin) / zRange;
    // gradient from #2d1b69 (deep purple) → #ff6f7d (pinkish) → #ffd166 (yellow)
    if (t < 0.5) {
      const u = t / 0.5;
      const r = Math.round(45 + (255 - 45) * u);
      const g = Math.round(27 + (111 - 27) * u);
      const b = Math.round(105 + (125 - 105) * u);
      return `rgb(${r},${g},${b})`;
    } else {
      const u = (t - 0.5) / 0.5;
      const r = Math.round(255 + (255 - 255) * u);
      const g = Math.round(111 + (209 - 111) * u);
      const b = Math.round(125 + (102 - 125) * u);
      return `rgb(${r},${g},${b})`;
    }
  };

  const quads: { d: string; color: string; depth: number }[] = [];
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const a = points[i][j];
      const b = points[i + 1][j];
      const c = points[i + 1][j + 1];
      const d = points[i][j + 1];
      const pa = project(a.x, a.y, a.z);
      const pb = project(b.x, b.y, b.z);
      const pc = project(c.x, c.y, c.z);
      const pd = project(d.x, d.y, d.z);
      const avgZ = (a.z + b.z + c.z + d.z) / 4;
      const path = `M${pa.px.toFixed(1)},${pa.py.toFixed(1)} L${pb.px.toFixed(1)},${pb.py.toFixed(1)} L${pc.px.toFixed(1)},${pc.py.toFixed(1)} L${pd.px.toFixed(1)},${pd.py.toFixed(1)} Z`;
      quads.push({
        d: path,
        color: colorFor(avgZ),
        depth: i + j,
      });
    }
  }

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height}>
        {quads.map((q, i) => (
          <Path
            key={i}
            d={q.d}
            fill={q.color}
            stroke={colors.background}
            strokeWidth={0.4}
            opacity={0.95}
          />
        ))}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  legend: {
    flexDirection: "row",
    gap: 12,
    justifyContent: "center",
    marginTop: 4,
    flexWrap: "wrap",
  },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  dot: { width: 10, height: 3, borderRadius: 1 },
  label: { fontSize: 10 },
});
