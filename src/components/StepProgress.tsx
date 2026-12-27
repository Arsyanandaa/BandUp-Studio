import { StyleSheet, View } from "react-native";

const TOTAL_STEPS = 4;

export default function StepProgress({ step }: { step: number }) {
  return (
    <View style={styles.row} accessibilityLabel={`Langkah ${step} dari ${TOTAL_STEPS}`}>
      {Array.from({ length: TOTAL_STEPS }, (_, i) => (
        <View key={i} style={[styles.bar, i < step && styles.barActive]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 6, marginBottom: 20 },
  bar: { flex: 1, height: 6, borderRadius: 3, backgroundColor: "rgba(255, 255, 255, 0.25)" },
  barActive: { backgroundColor: "#95A4FC" },
});
