import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from "react-native";
import {
  Gesture,
  GestureDetector,
} from "react-native-gesture-handler";
import Animated, {
  cancelAnimation,
  ReduceMotion,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Svg, {
  Circle,
  G,
  Line,
  Path,
  Polygon,
  Text as SvgText,
} from "react-native-svg";

import { FigureAnimationSchema } from "@workspace/api-zod";

import { useColors } from "@/hooks/useColors";
import { subscribeFigureT } from "@/lib/figureBus";
import type {
  FigureAnimation,
  FigureComputation,
  FigureHint,
  FigureRender,
} from "@/data/types";

type Pt = readonly [number, number];

/**
 * 把题目坐标（y 向上）转成 SVG 像素坐标（y 向下）。
 * 内部放大 SCALE 倍，这样字号 / 点半径等绝对像素值与图形保持合理比例。
 */
function makeProjector(vbW: number, vbH: number, padding = 16) {
  const SCALE = 30;
  const W = vbW * SCALE + padding * 2;
  const H = vbH * SCALE + padding * 2;
  return {
    W,
    H,
    project: (p: Pt): Pt => [p[0] * SCALE + padding, (vbH - p[1]) * SCALE + padding],
  };
}

function computePoint(
  spec: FigureComputation,
  resolved: Map<string, Pt>,
  t: number,
): Pt {
  const get = (n: string): Pt => {
    const v = resolved.get(n);
    if (!v) throw new Error(`unknown point: ${n}`);
    return v;
  };
  switch (spec.kind) {
    case "paramOnSegment": {
      const a = get(spec.from);
      const b = get(spec.to);
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    }
    case "rotate": {
      const src = get(spec.src);
      const c = get(spec.center);
      const rad = (spec.angleDeg * Math.PI) / 180;
      const dx = src[0] - c[0];
      const dy = src[1] - c[1];
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      return [c[0] + dx * cos - dy * sin, c[1] + dx * sin + dy * cos];
    }
    case "intersect": {
      const [a, b] = [get(spec.line1[0]), get(spec.line1[1])];
      const [c, d] = [get(spec.line2[0]), get(spec.line2[1])];
      const denom = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
      if (Math.abs(denom) < 1e-9) {
        return [(a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4];
      }
      const s =
        ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / denom;
      return [a[0] + s * (b[0] - a[0]), a[1] + s * (b[1] - a[1])];
    }
    case "reflect": {
      const src = get(spec.src);
      const a = get(spec.over[0]);
      const b = get(spec.over[1]);
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const len2 = dx * dx + dy * dy;
      if (len2 < 1e-9) return src;
      const u = ((src[0] - a[0]) * dx + (src[1] - a[1]) * dy) / len2;
      const fx = a[0] + u * dx;
      const fy = a[1] + u * dy;
      return [2 * fx - src[0], 2 * fy - src[1]];
    }
    case "paramOnPath": {
      const pts = spec.path.map((n) => get(n));
      if (pts.length < 2) return pts[0] ?? [0, 0];
      const lens: number[] = [];
      let total = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i]!;
        const b = pts[i + 1]!;
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        lens.push(l);
        total += l;
      }
      if (total < 1e-9) return pts[0]!;
      const target = Math.max(0, Math.min(1, t)) * total;
      let acc = 0;
      for (let i = 0; i < lens.length; i++) {
        const l = lens[i]!;
        if (target <= acc + l || i === lens.length - 1) {
          const u = l < 1e-9 ? 0 : (target - acc) / l;
          const a = pts[i]!;
          const b = pts[i + 1]!;
          return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
        }
        acc += l;
      }
      return pts[pts.length - 1]!;
    }
    default: {
      const _exhaustive: never = spec;
      throw new Error(`unknown computation: ${JSON.stringify(_exhaustive)}`);
    }
  }
}

function resolveAllPoints(anim: FigureAnimation, t: number): Map<string, Pt> {
  const out = new Map<string, Pt>();
  for (const [k, v] of Object.entries(anim.points)) out.set(k, v);
  for (const [name, spec] of Object.entries(anim.computed)) {
    out.set(name, computePoint(spec, out, t));
  }
  return out;
}

/** 校验动画配置是否结构完整（由 Zod schema 校验，不再手写字段检查） */
export function isValidAnimation(a: unknown): a is FigureAnimation {
  return FigureAnimationSchema.safeParse(a).success;
}

/** 找到当前 t 值命中的第一个 hint（如有），否则返回 null */
function findActiveHint(hints: FigureHint[] | undefined, tActual: number): FigureHint | null {
  if (!hints) return null;
  for (const h of hints) {
    if (Math.abs(tActual - h.whenT) <= h.tolerance) return h;
  }
  return null;
}

// 自动扫描速度（norm 单位/毫秒）和提示暂停时长
const SWEEP_SPEED = 0.00065; // 0 → 1 约 1.5 s
const HINT_PAUSE_MS = 1400;
const SWEEP_START_DELAY_MS = 500;

export function InteractiveFigure({
  animation,
  height = 240,
}: {
  animation: FigureAnimation;
  height?: number;
}): React.ReactElement | null {
  const colors = useColors();
  if (!isValidAnimation(animation)) return null;
  const { param } = animation;
  const span = param.max - param.min;

  const clampedDefault = Math.min(param.max, Math.max(param.min, param.default));
  const initialNorm = span > 0 ? (clampedDefault - param.min) / span : 0;

  const trackWidth = useSharedValue(0);
  const knobNorm = useSharedValue(initialNorm);
  const startNorm = useSharedValue(initialNorm);

  const [tNorm, setTNorm] = useState(initialNorm);
  const [isPlaying, setIsPlaying] = useState(false);

  const syncT = useCallback((n: number) => setTNorm(n), []);
  useAnimatedReaction(
    () => knobNorm.value,
    (curr, prev) => {
      if (prev === null || Math.abs(curr - (prev ?? -1)) > 0.001) {
        runOnJS(syncT)(curr);
      }
    },
    [syncT],
  );

  const tActual = param.min + tNorm * span;

  const points = useMemo(() => {
    try {
      return resolveAllPoints(animation, tNorm);
    } catch (err) {
      console.warn("InteractiveFigure: failed to resolve points", err);
      return new Map<string, Pt>();
    }
  }, [animation, tNorm]);

  const proj = useMemo(
    () => makeProjector(animation.viewBox.w, animation.viewBox.h),
    [animation.viewBox.w, animation.viewBox.h],
  );

  // ── 自动扫描逻辑 ──────────────────────────────────────────────────────
  const markDone = useCallback(() => setIsPlaying(false), []);

  const playSweep = useCallback(() => {
    if (span <= 0) return;
    cancelAnimation(knobNorm);
    setIsPlaying(true);

    // 把 hint 按 t 值排序，转成 norm 值
    const sortedHints = [...(animation.hints ?? [])]
      .sort((a, b) => a.whenT - b.whenT)
      .map((h) => Math.max(0, Math.min(1, (h.whenT - param.min) / span)));

    // 构建序列：先瞬间跳到 0，再 0 → hint1（暂停）→ … → defaultNorm
    // 注意：重置用 withTiming(0, {duration:0}) 放入序列内，而不是直接赋值，
    // 避免 Native 上 JS 线程赋值与 UI 线程动画启动的竞态条件导致动画失效。
    const segs: ReturnType<typeof withTiming>[] = [];

    // reduceMotion.Never：无论设备是否开启"减少动态效果"辅助功能，动画始终正常播放。
    // 这是教学动画，必须播出，用户可通过滑块随时接管控制权。
    const rm = ReduceMotion.Never;

    // 第一步：立刻跳到 0（duration:0 = 单帧瞬移，在 UI 线程保证顺序）
    segs.push(withTiming(0, { duration: 0, reduceMotion: rm }));

    let cur = 0;
    for (const hNorm of sortedHints) {
      const dur = Math.max(80, Math.abs(hNorm - cur) / SWEEP_SPEED);
      segs.push(withTiming(hNorm, { duration: dur, reduceMotion: rm }));
      segs.push(withTiming(hNorm, { duration: HINT_PAUSE_MS, reduceMotion: rm })); // hold
      cur = hNorm;
    }

    const finalDur = Math.max(80, Math.abs(initialNorm - cur) / SWEEP_SPEED);
    segs.push(
      withTiming(initialNorm, { duration: finalDur, reduceMotion: rm }, (finished) => {
        "worklet";
        if (finished) runOnJS(markDone)();
      }),
    );

    // segs 至少含 jump-to-0 + final，永远 >= 2 个，无需判空
    knobNorm.value = withSequence(
      ...(segs as unknown as Parameters<typeof withSequence>)
    ) as unknown as number;
  }, [animation.hints, initialNorm, knobNorm, markDone, param.min, span]);

  // 首次挂载后自动播放一次
  // 注意：不用 didAutoPlay ref 守卫——React 18 Strict Mode 会双重触发 useEffect，
  // 第一次 effect 设 current=true 后 cleanup 清掉，第二次 effect 直接 return，
  // 导致动画永远不播放。改用 cleanup clearTimeout 即可安全处理两种模式。
  useEffect(() => {
    const id = setTimeout(playSweep, SWEEP_START_DELAY_MS);
    return () => clearTimeout(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 监听外部"跳到 t"事件（来自 SolutionPanel 的步骤点击）
  useEffect(() => {
    const off = subscribeFigureT((tTarget: number) => {
      if (span <= 0) return;
      const clamped = Math.max(param.min, Math.min(param.max, tTarget));
      const norm = (clamped - param.min) / span;
      cancelAnimation(knobNorm);
      setIsPlaying(false);
      knobNorm.value = withTiming(norm, { duration: 450, reduceMotion: ReduceMotion.Never });
    });
    return off;
  }, [knobNorm, param.min, param.max, span]);

  // ── 拖动手势（中断自动扫描）────────────────────────────────────────────
  const pan = useMemo(
    () =>
      Gesture.Pan()
        .onBegin((e) => {
          "worklet";
          cancelAnimation(knobNorm);
          runOnJS(setIsPlaying)(false);
          startNorm.value = knobNorm.value;
          if (trackWidth.value > 0) {
            const r = Math.min(1, Math.max(0, e.x / trackWidth.value));
            knobNorm.value = r;
          }
        })
        .onUpdate((e) => {
          "worklet";
          if (trackWidth.value > 0) {
            const r = Math.min(1, Math.max(0, e.x / trackWidth.value));
            knobNorm.value = r;
          }
        })
        .activeOffsetX([-1, 1]),
    [knobNorm, startNorm, trackWidth],
  );

  const onTrackLayout = useCallback(
    (e: LayoutChangeEvent) => {
      trackWidth.value = e.nativeEvent.layout.width;
    },
    [trackWidth],
  );

  const knobStyle = useAnimatedStyle(() => ({
    left: `${knobNorm.value * 100}%`,
  }));
  const fillStyle = useAnimatedStyle(() => ({
    width: `${knobNorm.value * 100}%`,
  }));

  const colorFor = (def: string, override?: string): string => override ?? def;

  const displayValue = tActual.toFixed(2);

  const activeHint = useMemo(
    () => findActiveHint(animation.hints, tActual),
    [animation.hints, tActual],
  );

  const highlightedPoints = useMemo<Set<string>>(
    () => new Set(activeHint?.highlight ?? []),
    [activeHint],
  );

  return (
    <View
      style={[
        styles.wrap,
        { backgroundColor: colors.background, borderColor: colors.border },
      ]}
    >
      <View style={{ width: "100%", aspectRatio: proj.W / proj.H, maxHeight: height }}>
        <Svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${proj.W} ${proj.H}`}
          style={{ display: "flex" }}
        >
          <G>
            {animation.render.map((r, i) =>
              renderItem(r, i, points, proj.project, colors, colorFor, highlightedPoints),
            )}
          </G>
        </Svg>
      </View>

      {activeHint ? (
        <View
          style={[
            styles.hintBubble,
            { backgroundColor: colors.primary + "22", borderColor: colors.primary },
          ]}
        >
          <Text style={[styles.hintText, { color: colors.primary }]}>
            {activeHint.message}
          </Text>
        </View>
      ) : null}

      <View style={styles.controls}>
        <View style={styles.labelRow}>
          <Text style={[styles.label, { color: colors.foreground }]}>
            {param.label ?? param.name} = {displayValue}
          </Text>
          <Pressable
            onPress={() => {
              if (isPlaying) {
                cancelAnimation(knobNorm);
                setIsPlaying(false);
              } else {
                playSweep();
              }
            }}
            style={[
              styles.playBtn,
              {
                backgroundColor: isPlaying
                  ? colors.primary + "22"
                  : colors.primary + "18",
                borderColor: colors.primary + "55",
              },
            ]}
            hitSlop={8}
          >
            <Text style={[styles.playBtnText, { color: colors.primary }]}>
              {isPlaying ? "⏹" : "▶"}
            </Text>
          </Pressable>
        </View>

        <GestureDetector gesture={pan}>
          <Animated.View
            style={[styles.track, { backgroundColor: colors.border }]}
            onLayout={onTrackLayout}
          >
            <Animated.View
              style={[
                styles.fill,
                { backgroundColor: colors.primary },
                fillStyle,
              ]}
            />
            <Animated.View
              style={[
                styles.knob,
                {
                  backgroundColor: isPlaying ? colors.primary : colors.primary,
                  borderColor: colors.background,
                  transform: activeHint ? [{ scale: 1.25 }] : [{ scale: 1 }],
                },
                knobStyle,
              ]}
              pointerEvents="none"
            />
          </Animated.View>
        </GestureDetector>

        <View style={styles.rangeRow}>
          <Text style={[styles.rangeText, { color: colors.mutedForeground }]}>
            {param.min}
          </Text>
          <Text style={[styles.rangeText, { color: colors.mutedForeground }]}>
            {param.max}
          </Text>
        </View>
      </View>
    </View>
  );
}

const HIGHLIGHT_COLOR = "#f59e0b";

function renderItem(
  r: FigureRender,
  key: number,
  points: Map<string, Pt>,
  project: (p: Pt) => Pt,
  colors: ReturnType<typeof useColors>,
  colorFor: (def: string, override?: string) => string,
  highlightedPoints: Set<string>,
): React.ReactElement | null {
  const get = (n: string): Pt => {
    const p = points.get(n);
    if (!p) return [0, 0];
    return project(p);
  };
  const getRaw = (n: string): Pt => points.get(n) ?? [0, 0];

  const isHighlighted = (names: string[]): boolean =>
    highlightedPoints.size > 0 && names.some((n) => highlightedPoints.has(n));

  switch (r.kind) {
    case "polygon": {
      const pts = r.points.map(get);
      const hl = isHighlighted(r.points);
      return (
        <Polygon
          key={key}
          points={pts.map((p) => `${p[0]},${p[1]}`).join(" ")}
          fill={r.fill ?? "rgba(120,180,255,0.15)"}
          stroke={hl ? HIGHLIGHT_COLOR : colorFor(colors.foreground, r.stroke)}
          strokeWidth={hl ? 2.5 : 1.4}
          strokeDasharray={r.dashed ? "4 3" : undefined}
        />
      );
    }
    case "segment": {
      const a = get(r.from);
      const b = get(r.to);
      const hl = isHighlighted([r.from, r.to]);
      return (
        <Line
          key={key}
          x1={a[0]}
          y1={a[1]}
          x2={b[0]}
          y2={b[1]}
          stroke={hl ? HIGHLIGHT_COLOR : colorFor(colors.foreground, r.stroke)}
          strokeWidth={hl ? 2.8 : (r.width ?? 1.4)}
          strokeDasharray={r.dashed ? "4 3" : undefined}
        />
      );
    }
    case "point": {
      const p = get(r.at);
      const hl = isHighlighted([r.at]);
      return (
        <Circle
          key={key}
          cx={p[0]}
          cy={p[1]}
          r={hl ? (r.r ?? 3.5) * 1.6 : (r.r ?? 3.5)}
          fill={hl ? HIGHLIGHT_COLOR : colorFor(colors.primary, r.color)}
        />
      );
    }
    case "label": {
      const p = get(r.at);
      const hl = isHighlighted([r.at]);
      return (
        <SvgText
          key={key}
          x={p[0] + (r.dx ?? 0)}
          y={p[1] + (r.dy ?? 0)}
          fontSize={hl ? 13 : 11}
          fontWeight={hl ? "bold" : "normal"}
          fill={hl ? HIGHLIGHT_COLOR : colorFor(colors.foreground, r.color)}
        >
          {r.text}
        </SvgText>
      );
    }
    case "angleArc": {
      const center = get(r.at);
      const a = get(r.from);
      const b = get(r.to);
      const va = [a[0] - center[0], a[1] - center[1]] as const;
      const vb = [b[0] - center[0], b[1] - center[1]] as const;
      const len = (v: readonly number[]): number => Math.hypot(v[0], v[1]);
      const la = len(va);
      const lb = len(vb);
      if (la < 1e-6 || lb < 1e-6) return null;
      const radius = r.r ?? 14;
      const p1 = [center[0] + (va[0] / la) * radius, center[1] + (va[1] / la) * radius];
      const p2 = [center[0] + (vb[0] / lb) * radius, center[1] + (vb[1] / lb) * radius];
      const cross = va[0] * vb[1] - va[1] * vb[0];
      const sweep = cross > 0 ? 0 : 1;
      const d = `M ${p1[0]} ${p1[1]} A ${radius} ${radius} 0 0 ${sweep} ${p2[0]} ${p2[1]}`;
      const mid = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
      const labelOffset = 1.4;
      return (
        <G key={key}>
          <Path
            d={d}
            stroke={colorFor(colors.primary, r.color)}
            strokeWidth={1.2}
            fill="none"
          />
          {r.label ? (
            <SvgText
              x={center[0] + ((mid[0] - center[0]) * labelOffset)}
              y={center[1] + ((mid[1] - center[1]) * labelOffset)}
              fontSize={10}
              fill={colorFor(colors.primary, r.color)}
            >
              {r.label}
            </SvgText>
          ) : null}
        </G>
      );
    }
    case "lengthLabel": {
      const a = getRaw(r.from);
      const b = getRaw(r.to);
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const digits = r.digits ?? 2;
      const projA = project(a);
      const projB = project(b);
      const mid: Pt = [(projA[0] + projB[0]) / 2, (projA[1] + projB[1]) / 2];
      const text = `${r.prefix ?? ""}${length.toFixed(digits)}`;
      const hl = isHighlighted([r.from, r.to]);
      return (
        <SvgText
          key={key}
          x={mid[0] + (r.dx ?? 0)}
          y={mid[1] + (r.dy ?? -4)}
          fontSize={hl ? 12 : 10}
          fontWeight={hl ? "bold" : "normal"}
          fill={hl ? HIGHLIGHT_COLOR : colorFor(colors.primary, r.color)}
          textAnchor="middle"
        >
          {text}
        </SvgText>
      );
    }
    case "emoji": {
      const p = get(r.at);
      const size = r.size ?? 22;
      return (
        <SvgText
          key={key}
          x={p[0] + (r.dx ?? 0)}
          y={p[1] + (r.dy ?? 0) + size * 0.35}
          fontSize={size}
          textAnchor="middle"
        >
          {r.text}
        </SvgText>
      );
    }
    case "wave": {
      const a = get(r.from);
      const b = get(r.to);
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const len = Math.hypot(dx, dy);
      if (len < 1e-6) return null;
      const waves = Math.max(1, Math.round(r.waves ?? 6));
      const amp = (r.amplitude ?? 0.25) * 30; // 与 SCALE 对齐
      const ux = dx / len;
      const uy = dy / len;
      const nx = -uy;
      const ny = ux;
      const seg = len / waves;
      let d = `M ${a[0]} ${a[1]}`;
      for (let i = 0; i < waves; i++) {
        const x0 = a[0] + ux * seg * i;
        const y0 = a[1] + uy * seg * i;
        const xm = x0 + ux * seg * 0.5;
        const ym = y0 + uy * seg * 0.5;
        const sgn = i % 2 === 0 ? -1 : 1;
        const cx = xm + nx * amp * sgn;
        const cy = ym + ny * amp * sgn;
        const x1 = a[0] + ux * seg * (i + 1);
        const y1 = a[1] + uy * seg * (i + 1);
        d += ` Q ${cx} ${cy} ${x1} ${y1}`;
      }
      return (
        <Path
          key={key}
          d={d}
          stroke={r.color ?? "#3b82f6"}
          strokeWidth={r.width ?? 2}
          fill="none"
          strokeLinecap="round"
        />
      );
    }
    case "rect": {
      const a = get(r.from);
      const b = get(r.to);
      const x = Math.min(a[0], b[0]);
      const y = Math.min(a[1], b[1]);
      const w = Math.abs(b[0] - a[0]);
      const h = Math.abs(b[1] - a[1]);
      return (
        <Path
          key={key}
          d={`M ${x} ${y} h ${w} v ${h} h ${-w} z`}
          fill={r.fill ?? "rgba(180,220,140,0.3)"}
          stroke={r.stroke ?? "none"}
        />
      );
    }
    default: {
      const _exhaustive: never = r;
      void _exhaustive;
      return null;
    }
  }
}

const styles = StyleSheet.create({
  wrap: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 8,
    gap: 8,
    overflow: "hidden",
  },
  controls: { gap: 4, marginTop: 4 },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  label: { fontSize: 12, fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace", flex: 1 },
  playBtn: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginLeft: 8,
  },
  playBtnText: { fontSize: 12, fontWeight: "600" },
  track: {
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    paddingHorizontal: 0,
  },
  fill: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: 14,
    opacity: 0.3,
  },
  knob: {
    position: "absolute",
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    top: 5,
    marginLeft: -9,
  },
  rangeRow: { flexDirection: "row", justifyContent: "space-between" },
  rangeText: { fontSize: 10 },
  hintBubble: {
    borderWidth: 1.5,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  hintText: {
    fontSize: 13,
    fontWeight: "600",
    lineHeight: 18,
  },
});
