import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

type IconName = keyof typeof Ionicons.glyphMap;

type Props = {
  icon: IconName;
  onPress: () => void;
  accessibilityLabel: string;
  badge?: number;
  danger?: boolean;
  loading?: boolean;
};

export default function HomeActionButton({
  icon,
  onPress,
  accessibilityLabel,
  badge = 0,
  danger = false,
  loading = false,
}: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.button,
        danger && styles.danger,
        pressed && styles.pressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color="#fff" />
      ) : (
        <Ionicons name={icon} size={21} color="#fff" />
      )}

      {badge > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText} numberOfLines={1}>
            {badge > 99 ? "99+" : badge}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(7,13,51,0.62)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.22)",
    alignItems: "center",
    justifyContent: "center",
  },
  danger: {
    backgroundColor: "rgba(185,58,75,0.82)",
    borderColor: "rgba(255,255,255,0.25)",
  },
  pressed: {
    opacity: 0.65,
    transform: [{ scale: 0.94 }],
  },
  badge: {
    position: "absolute",
    top: -6,
    right: -6,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 4,
    backgroundColor: "#FF3B4E",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#070D33",
  },
  badgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "800",
    lineHeight: 12,
  },
});
