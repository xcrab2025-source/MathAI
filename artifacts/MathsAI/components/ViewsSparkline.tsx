import { useEffect, useMemo, useState } from "react";
import {
  type GestureResponderEvent,
  Text,
  View,
} from "react-native";
import Svg, { Circle, Polyline, Rect } from "react-native-svg";

import { fetchBankViewsTimeseries } from "@/lib/api";
import { useColors } from "@/hooks/useColors";

type Props = {
  id: string;
  days?: number;
  width?: number;
  height?: number;
  onTotal?: (total: number) => void;
  /**
   * 如果父组件已经批量拉到了 series（比如题库列表统一请求一次),
   * 直接传进来就不会再单独发请求。null 表示"已知该题没有访问数据,不要画"。
   */
  series?: { date: string; count: number }[] | null;
};

function formatDateLabel(iso: string): string {
  // 期望 "YYYY-MM-DD";容错处理 "YYYY/MM/DD" 等
  const m = iso.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (!m) return iso;
  return `${parseInt(m[2], 10)}月${parseInt(m[3], 10)}日`;
}

/**
 * 迷你折线图,显示该题最近 N 天的每日访问数。
 * 没有访问数据时不渲染任何东西(交给父组件兜底)。
 * 数据来源是后端按日期聚合后的纯计数,没有任何用户标识。
 *
 * 交互:长按(mobile)或 hover(web)某一点会浮出气泡显示
 * "5月7日 · 3 次",触摸/指针离开后消失。
 */
export function ViewsSparkline({
  id,
  days = 14,
  width = 64,
  height = 18,
  onTotal,
  series: seriesProp,
}: Props): React.ReactElement | null {
  const colors = useColors();
  const [fetched, setFetched] = useState<
    { date: string; count: number }[] | null
  >(null);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  // 父组件传了 series（或显式传 null）就不自己拉数据
  const externallyProvided = seriesProp !== undefined;

  useEffect(() => {
    if (externallyProvided) return;
    if (!id || id.startsWith("user-")) return;
    let cancelled = false;
    fetchBankViewsTimeseries(id, days)
      .then((res) => {
        if (cancelled) return;
        setFetched(res.series);
        onTotal?.(res.views);
      })
      .catch(() => {
        // 静默失败:趋势图是次要功能
      });
    return () => {
      cancelled = true;
    };
  }, [id, days, onTotal, externallyProvided]);

  const series = externallyProvided ? seriesProp : fetched;

  const layout = useMemo(() => {
    if (!series || series.length === 0) return null;
    const max = series.reduce((m, p) => (p.count > m ? p.count : m), 0);
    const pad = 2;
    const usableW = width - pad * 2;
    const usableH = height - pad * 2;
    const stepX = series.length > 1 ? usableW / (series.length - 1) : 0;
    const coords = series.map((p, i) => {
      const x = pad + i * stepX;
      const y =
        max > 0 ? pad + usableH - (p.count / max) * usableH : pad + usableH;
      return { x, y };
    });
    const points = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(" ");
    return { max, pad, stepX, coords, points };
  }, [series, width, height]);

  if (!series || series.length === 0 || !layout) return null;

  const locateIndex = (locationX: number): number => {
    const { pad, stepX } = layout;
    if (series.length === 1) return 0;
    const clamped = Math.max(pad, Math.min(width - pad, locationX));
    const i = Math.round((clamped - pad) / (stepX || 1));
    return Math.max(0, Math.min(series.length - 1, i));
  };

  const handleTouch = (e: GestureResponderEvent) => {
    setActiveIdx(locateIndex(e.nativeEvent.locationX));
  };
  const clearActive = () => setActiveIdx(null);

  // RN Web 也支持 onMouseMove/onMouseLeave,用作 hover 行为
  // (RN 类型未声明这些 prop,所以用 any 透传)
  const webHover: Record<string, unknown> = {
    onMouseMove: (e: { nativeEvent: { offsetX?: number; locationX?: number } }) => {
      const x = e.nativeEvent.offsetX ?? e.nativeEvent.locationX ?? 0;
      setActiveIdx(locateIndex(x));
    },
    onMouseLeave: clearActive,
  };

  const active = activeIdx !== null ? layout.coords[activeIdx] : null;
  const activePoint = activeIdx !== null ? series[activeIdx] : null;

  // tooltip 宽度估算:文案约 9~11 个字符,每字符 ~7px + padding
  const tooltipW = 92;
  const tooltipLeft = active
    ? Math.max(0, Math.min(width - tooltipW, active.x - tooltipW / 2))
    : 0;

  return (
    <View style={{ width, height, position: "relative" }}>
      <View
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={handleTouch}
        onResponderMove={handleTouch}
        onResponderRelease={clearActive}
        onResponderTerminate={clearActive}
        {...webHover}
      >
        <Svg width={width} height={height}>
          <Rect
            x={0}
            y={height - 1}
            width={width}
            height={1}
            fill={colors.border}
            opacity={0.6}
          />
          <Polyline
            points={layout.points}
            fill="none"
            stroke={layout.max > 0 ? colors.primary : colors.mutedForeground}
            strokeWidth={1.4}
            strokeLinejoin="round"
            strokeLinecap="round"
            opacity={layout.max > 0 ? 0.95 : 0.4}
          />
          {active ? (
            <Circle
              cx={active.x}
              cy={active.y}
              r={2.5}
              fill={colors.primary}
            />
          ) : null}
        </Svg>
      </View>
      {active && activePoint ? (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: tooltipLeft,
            bottom: height + 4,
            width: tooltipW,
            paddingHorizontal: 6,
            paddingVertical: 3,
            borderRadius: 4,
            backgroundColor: colors.foreground,
            alignItems: "center",
          }}
        >
          <Text
            style={{
              fontSize: 10,
              color: colors.background,
            }}
            numberOfLines={1}
          >
            {`${formatDateLabel(activePoint.date)} · ${activePoint.count} 次`}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
