import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { adminColors } from "@/styles/admin";
import type { Question } from "@/types/admin";
import { DifficultyBadge } from "./AdminBadges";

type QuestionCardProps = {
  question: Question;
  lessonTitle: string;
  onEdit: () => void;
  onDelete: () => void;
};

export function QuestionCard({ question, lessonTitle, onEdit, onDelete }: QuestionCardProps) {
  const answerText = question.options[question.correctOption];

  return (
    <Pressable onPress={onEdit} style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}>
      <View style={styles.topRow}>
        <View style={styles.lessonPill}>
          <Ionicons name="layers-outline" size={12} color={adminColors.primary} />
          <Text style={styles.lessonText} numberOfLines={1}>
            {lessonTitle}
          </Text>
        </View>
        <DifficultyBadge difficulty={question.difficulty} />
      </View>

      <Text style={styles.prompt} numberOfLines={3}>
        {question.prompt}
      </Text>

      <View style={styles.answerRow}>
        <View style={styles.keyChip}>
          <Text style={styles.keyChipText}>Kunci {question.correctOption}</Text>
        </View>
        <Text style={styles.answerText} numberOfLines={1}>
          {answerText}
        </Text>
      </View>

      <View style={styles.actions}>
        <Text style={styles.orderText}>Urutan #{question.orderIndex}</Text>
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
  lessonPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: adminColors.bgElevated,
    borderWidth: 1,
    borderColor: adminColors.borderSoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  lessonText: {
    flex: 1,
    fontFamily: "Poppins_600SemiBold",
    fontSize: 11,
    color: adminColors.primary,
  },
  prompt: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 14,
    lineHeight: 20,
    color: adminColors.text,
  },
  answerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(59, 214, 113, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(59, 214, 113, 0.25)",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  keyChip: {
    backgroundColor: "rgba(59, 214, 113, 0.2)",
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  keyChipText: {
    fontFamily: "Poppins_700Bold",
    fontSize: 10.5,
    color: adminColors.success,
  },
  answerText: {
    flex: 1,
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: adminColors.text,
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: adminColors.borderSoft,
  },
  orderText: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: adminColors.muted,
    marginRight: "auto",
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
    borderColor: "rgba(255, 107, 107, 0.35)",
    backgroundColor: "rgba(255, 107, 107, 0.1)",
  },
  actionText: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 12,
  },
});
