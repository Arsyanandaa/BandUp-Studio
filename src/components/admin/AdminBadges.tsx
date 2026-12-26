import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import {
  type Difficulty,
  type LessonStatus,
  type SkillCategory,
  getCategoryMeta,
  getDifficultyMeta,
  getStatusMeta,
} from "@/types/admin";

export function CategoryBadge({ category }: { category: SkillCategory }) {
  const meta = getCategoryMeta(category);
  return (
    <View style={[styles.badge, { backgroundColor: `${meta.color}22`, borderColor: `${meta.color}66` }]}>
      <Ionicons name={meta.icon} size={12} color={meta.color} />
      <Text style={[styles.text, { color: meta.color }]}>{meta.label}</Text>
    </View>
  );
}

export function StatusBadge({ status }: { status: LessonStatus }) {
  const meta = getStatusMeta(status);
  return (
    <View style={[styles.badge, { backgroundColor: `${meta.color}22`, borderColor: `${meta.color}66` }]}>
      <View style={[styles.dot, { backgroundColor: meta.color }]} />
      <Text style={[styles.text, { color: meta.color }]}>{meta.label}</Text>
    </View>
  );
}

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  const meta = getDifficultyMeta(difficulty);
  return (
    <View style={[styles.badge, { backgroundColor: `${meta.color}22`, borderColor: `${meta.color}66` }]}>
      <Text style={[styles.text, { color: meta.color }]}>{meta.label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  text: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 11,
  },
});
