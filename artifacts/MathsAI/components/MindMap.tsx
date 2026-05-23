import { useMemo, useRef, useState } from "react";
import {
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Svg, { Path, Rect } from "react-native-svg";

import { useColors } from "@/hooks/useColors";

/**
 * Wraps any mind-map content with pan + pinch-to-zoom interactions.
 * Uses PanResponder (no extra deps) to support 1-finger pan and
 * 2-finger pinch zoom, plus tap-to-reset on long-press.
 */
function PanZoom({
  children,
  width,
  height,
}: {
  children: React.ReactNode;
  width: number;
  height: number;
}): React.ReactElement {
  const [tx, setTx] = useState(0);
  const [ty, setTy] = useState(0);
  const [scale, setScale] = useState(1);
  const start = useRef({ tx: 0, ty: 0, scale: 1, dist: 0 });

  const distance = (
    t: { pageX: number; pageY: number }[],
  ): number => {
    if (t.length < 2) return 0;
    const dx = t[0].pageX - t[1].pageX;
    const dy = t[0].pageY - t[1].pageY;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 4 || Math.abs(g.dy) > 4 || g.numberActiveTouches >= 2,
      onPanResponderGrant: (e) => {
        start.current = {
          tx,
          ty,
          scale,
          dist: distance(e.nativeEvent.touches),
        };
      },
      onPanResponderMove: (e, g) => {
        if (g.numberActiveTouches >= 2) {
          const d = distance(e.nativeEvent.touches);
          if (start.current.dist > 0) {
            const next = Math.max(
              0.5,
              Math.min(2.5, (start.current.scale * d) / start.current.dist),
            );
            setScale(next);
          }
        } else {
          setTx(start.current.tx + g.dx);
          setTy(start.current.ty + g.dy);
        }
      },
    }),
  ).current;

  const reset = (): void => {
    setTx(0);
    setTy(0);
    setScale(1);
  };

  return (
    <View
      style={{ width, height, overflow: "hidden" }}
      {...responder.panHandlers}
    >
      <View
        style={{
          width,
          height,
          transform: [{ translateX: tx }, { translateY: ty }, { scale }],
        }}
      >
        {children}
      </View>
      <Pressable onLongPress={reset} style={styles.resetTap}>
        <Text style={styles.resetText}>双指缩放 · 长按复位</Text>
      </Pressable>
    </View>
  );
}

export type MindNode = {
  id: string;
  label: string;
  color?: string;
  side?: "left" | "right";
};

/**
 * A horizontal "fishbone" mind map: a central node with branches splitting
 * left and right, with optional second-level children.
 */
export function HorizontalMindMap({
  center,
  branches,
  onSelect,
  height,
}: {
  center: string;
  branches: { id: string; label: string; color: string; side: "left" | "right" }[];
  onSelect?: (id: string) => void;
  height?: number;
}): React.ReactElement {
  const colors = useColors();
  const width = 320;
  const left = branches.filter((b) => b.side === "left");
  const right = branches.filter((b) => b.side === "right");
  const rowH = 56;
  const rows = Math.max(left.length, right.length, 1);
  const h = height ?? Math.max(220, rows * rowH + 40);
  const cx = width / 2;
  const cy = h / 2;

  const positions = useMemo(() => {
    const layout: { node: typeof branches[number]; x: number; y: number }[] = [];
    const layoutSide = (
      list: typeof left,
      side: "left" | "right",
    ): void => {
      const total = list.length;
      const startY = cy - ((total - 1) * rowH) / 2;
      list.forEach((node, i) => {
        const y = startY + i * rowH;
        const x = side === "left" ? 8 : width - 128;
        layout.push({ node, x, y });
      });
    };
    layoutSide(left, "left");
    layoutSide(right, "right");
    return layout;
  }, [left, right, cy]);

  return (
    <PanZoom width={width} height={h}>
    <View style={{ width, height: h, alignSelf: "center" }}>
      <Svg width={width} height={h} style={StyleSheet.absoluteFill}>
        {positions.map(({ node, x, y }) => {
          const startX = node.side === "left" ? x + 120 : x;
          const endX = cx;
          const c1x = (startX + endX) / 2;
          const d = `M${startX},${y + 18} C${c1x},${y + 18} ${c1x},${cy} ${endX},${cy}`;
          return (
            <Path
              key={node.id + "-l"}
              d={d}
              stroke={node.color}
              strokeWidth={1.4}
              fill="none"
              opacity={0.7}
            />
          );
        })}
        <Rect
          x={cx - 56}
          y={cy - 22}
          width={112}
          height={44}
          rx={22}
          fill={colors.primary}
        />
      </Svg>
      <View
        style={[
          styles.center,
          { left: cx - 56, top: cy - 22 },
        ]}
        pointerEvents="none"
      >
        <Text style={[styles.centerText, { color: colors.primaryForeground }]}>
          {center}
        </Text>
      </View>
      {positions.map(({ node, x, y }) => (
        <Pressable
          key={node.id}
          onPress={() => onSelect?.(node.id)}
          style={[
            styles.node,
            {
              left: x,
              top: y,
              backgroundColor: node.color + "44",
              borderColor: node.color,
            },
          ]}
        >
          <Text
            numberOfLines={2}
            style={[styles.nodeLabel, { color: colors.foreground }]}
          >
            {node.label}
          </Text>
        </Pressable>
      ))}
    </View>
    </PanZoom>
  );
}

/**
 * Radial mind map: a central node with branches arranged in a circle.
 */
export function RadialMindMap({
  center,
  nodes,
  onSelect,
  size = 320,
}: {
  center: string;
  nodes: { id: string; label: string; color: string }[];
  onSelect?: (id: string) => void;
  size?: number;
}): React.ReactElement {
  const colors = useColors();
  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2 - 56;

  return (
    <PanZoom width={size} height={size}>
    <View style={{ width: size, height: size, alignSelf: "center" }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        {nodes.map((n, i) => {
          const angle = (i / nodes.length) * Math.PI * 2 - Math.PI / 2;
          const x = cx + Math.cos(angle) * radius;
          const y = cy + Math.sin(angle) * radius;
          const c1x = cx + Math.cos(angle) * (radius * 0.5);
          const c1y = cy + Math.sin(angle) * (radius * 0.5);
          const d = `M${cx},${cy} Q${c1x},${c1y} ${x},${y}`;
          return (
            <Path
              key={n.id + "-l"}
              d={d}
              stroke={n.color}
              strokeWidth={1}
              fill="none"
              opacity={0.55}
            />
          );
        })}
      </Svg>
      <View
        style={[
          styles.radialCenter,
          { left: cx - 44, top: cy - 22, backgroundColor: colors.primary },
        ]}
      >
        <Text style={{ color: colors.primaryForeground, fontWeight: "600" }}>
          {center}
        </Text>
      </View>
      {nodes.map((n, i) => {
        const angle = (i / nodes.length) * Math.PI * 2 - Math.PI / 2;
        const x = cx + Math.cos(angle) * radius - 36;
        const y = cy + Math.sin(angle) * radius - 14;
        return (
          <Pressable
            key={n.id}
            onPress={() => onSelect?.(n.id)}
            style={[
              styles.radialNode,
              {
                left: x,
                top: y,
                backgroundColor: n.color + "33",
                borderColor: n.color,
              },
            ]}
          >
            <Text
              numberOfLines={1}
              style={[styles.radialNodeText, { color: colors.foreground }]}
            >
              {n.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
    </PanZoom>
  );
}

const styles = StyleSheet.create({
  center: {
    position: "absolute",
    width: 112,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  centerText: { fontWeight: "600", fontSize: 13 },
  node: {
    position: "absolute",
    width: 120,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  nodeLabel: { fontSize: 12, fontWeight: "500" },
  radialCenter: {
    position: "absolute",
    width: 88,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
  },
  radialNode: {
    position: "absolute",
    minWidth: 72,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
  },
  radialNodeText: { fontSize: 11, fontWeight: "500" },
  resetTap: {
    position: "absolute",
    bottom: 4,
    right: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  resetText: { fontSize: 9, color: "#9a93b0" },
});
