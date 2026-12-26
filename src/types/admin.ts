export type SkillCategory = "reading" | "listening" | "writing" | "speaking";

export type LessonStatus = "published" | "draft";

export type Difficulty = "easy" | "medium" | "hard";

export type OptionKey = "A" | "B" | "C" | "D";

export const SKILL_CATEGORIES: { value: SkillCategory; label: string; color: string; icon: "book" | "headset" | "create" | "mic" }[] = [
  { value: "reading", label: "Reading", color: "#8B93FF", icon: "book" },
  { value: "listening", label: "Listening", color: "#4FD1C5", icon: "headset" },
  { value: "writing", label: "Writing", color: "#FFD166", icon: "create" },
  { value: "speaking", label: "Speaking", color: "#F472B6", icon: "mic" },
];

export const LESSON_STATUSES: { value: LessonStatus; label: string; color: string }[] = [
  { value: "published", label: "Published", color: "#3BD671" },
  { value: "draft", label: "Draft", color: "#FF8A00" },
];

export const DIFFICULTIES: { value: Difficulty; label: string; color: string }[] = [
  { value: "easy", label: "Mudah", color: "#3BD671" },
  { value: "medium", label: "Sedang", color: "#FFD166" },
  { value: "hard", label: "Sulit", color: "#FF6B6B" },
];

export const OPTION_KEYS: OptionKey[] = ["A", "B", "C", "D"];

export const TARGET_BANDS = ["5.5", "6.0", "6.5", "7.0", "7.5", "8.0", "8.5"] as const;

export interface Lesson {
  id: string;
  title: string;
  category: SkillCategory;
  targetBand: string;
  durationMinutes: number;
  orderIndex: number;
  status: LessonStatus;
  description: string;
  questionsCount?: number;
  updatedAt: string;
}

export type LessonInput = Omit<Lesson, "id" | "questionsCount" | "updatedAt">;

export interface Question {
  id: string;
  lessonId: string;
  prompt: string;
  passage: string;
  options: Record<OptionKey, string>;
  correctOption: OptionKey;
  explanation: string;
  difficulty: Difficulty;
  orderIndex: number;
  updatedAt: string;
}

export type QuestionInput = Omit<Question, "id" | "updatedAt">;

export type AdminDataMode = "api" | "mock";

export function getCategoryMeta(category: SkillCategory) {
  return SKILL_CATEGORIES.find((c) => c.value === category) ?? SKILL_CATEGORIES[0];
}

export function getStatusMeta(status: LessonStatus) {
  return LESSON_STATUSES.find((s) => s.value === status) ?? LESSON_STATUSES[1];
}

export function getDifficultyMeta(difficulty: Difficulty) {
  return DIFFICULTIES.find((d) => d.value === difficulty) ?? DIFFICULTIES[1];
}
