import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { adminColors } from "@/styles/admin";
import type { Lesson } from "@/types/admin";
import { CategoryBadge, StatusBadge } from "./AdminBadges";

type LessonCardProps = {
  lesson: Lesson;
  questionCount: number;
  onEdit: () => void;
  onViewQuestions: () => void;
  onDelete: () => void;
};

export function LessonCard({ lesson, questionCount, onEdit, onViewQuestions, onDelete }: LessonCardProps) {
  return (
    <Pressable onPress={onEdit} style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}>
      <View style={styles.topRow}>
        <CategoryBadge category={lesson.category} />
        <StatusBadge status={lesson.status} />
      </View>

      <Text style={styles.title}>{lesson.title}</Text>
      {lesson.description ? (
        <Text style={styles.desc} numberOfLines={2}>
          {lesson.description}
        </Text>
      ) : null}

      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <Ionicons name="trophy-outline" size={13} color={adminColors.gold} />
          <Text style={styles.metaText}>Band {lesson.targetBand}</Text>
        </View>
        <View style={styles.metaItem}>
          <Ionicons name="time-outline" size={13} color={adminColors.muted} />
          <Text style={styles.metaText}>{lesson.durationMinutes} mnt</Text>
        </View>
        <View style={styles.metaItem}>
          <Ionicons name="help-circle-outline" size={13} color={adminColors.info} />
          <Text style={styles.metaText}>{questionCount} soal</Text>
        </View>
        <View style={styles.metaItem}>
          <Ionicons name="reorder-two-outline" size={13} color={adminColors.muted} />
          <Text style={styles.metaText}>#{lesson.orderIndex}</Text>
        </View>
      </View>

      <View style={styles.actions}>
        <Pressable onPress={onViewQuestions} style={styles.actionBtn}>
          <Ionicons name="list" size={14} color={adminColors.info} />
          <Text style={[styles.actionText, { color: adminColors.info }]}>Soal ({questionCount})</Text>
        </Pressable>
        <Pressable onPress={onEdit} style={styles.actionBtn}>
          <Ionicons name="create-outline" size={14} color={adminColors.primary} />
          <Text style={[styles.actionText, { color: adminColors.primary }]}>Edit</Text>
        </Pressable>
        <Pressable onPress={onDelete} style={[styles.actionBtn, styles.deleteBtn]}>
          <Ionicons name="trash-outline" size={14} color={adminColors.danger} />
        </Pressable>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: adminColors.card,
    borderWidth: 1,
    borderColor: adminColors.border,
    borderRadius: 18,
    padding: 16,
    gap: 10,
  },
  cardPressed: {
    backgroundColor: adminColors.cardPressed,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  title: {
    fontFamily: "Poppins_700Bold",
    fontSize: 15,
    color: adminColors.text,
  },
  desc: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12.5,
    lineHeight: 18,
    color: adminColors.muted,
    marginTop: -4,
  },
  metaRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    paddingTop: 2,
  },
  metaItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: adminColors.muted,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: adminColors.borderSoft,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    backgroundColor: adminColors.bgElevated,
    borderWidth: 1,
    borderColor: adminColors.borderSoft,
  },
  deleteBtn: {
    marginLeft: "auto",
    borderColor: "rgba(255, 107, 107, 0.35)",
    backgroundColor: "rgba(255, 107, 107, 0.1)",
  },
  actionText: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 12,
  },
});
