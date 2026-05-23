import { Platform, StyleSheet, View } from "react-native";
import { SvgXml } from "react-native-svg";

import { useColors } from "@/hooks/useColors";

/**
 * Renders an inline SVG figure attached to a problem (geometry diagram,
 * function plot sketch, etc.). The SVG string is produced by the AI
 * generator and sanitized server-side.
 */
export function ProblemFigure({
  svg,
  height = 180,
}: {
  svg: string;
  height?: number;
}): React.ReactElement | null {
  const colors = useColors();
  if (!svg) return null;
  return (
    <View
      style={[
        styles.wrap,
        { backgroundColor: colors.background, borderColor: colors.border },
      ]}
    >
      {Platform.OS === "web" ? (
        <div
          style={{
            width: "100%",
            height,
            overflow: "hidden",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
          }}
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{
            __html: svg.replace(
              /<svg /,
              `<svg style="max-width:100%;height:${height}px;display:block;" `
            ),
          }}
        />
      ) : (
        <SvgXml xml={svg} width="100%" height={height} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 8,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
});
