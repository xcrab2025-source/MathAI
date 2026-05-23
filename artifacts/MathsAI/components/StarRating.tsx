import { Feather } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

import { useColors } from "@/hooks/useColors";

export function StarRating({
  difficulty,
  size = 12,
}: {
  difficulty: number;
  size?: number;
}): React.ReactElement {
  const colors = useColors();
  const filled = Math.max(1, Math.min(5, Math.round(difficulty * 5)));
  return (
    <View style={styles.row}>
      {Array.from({ length: 5 }).map((_, i) => (
        <Feather
          key={i}
          name="star"
          size={size}
          color={i < filled ? colors.warning : colors.border}
          style={{ marginRight: 1 }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center" },
});
