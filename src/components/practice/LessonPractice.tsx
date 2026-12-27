import { useAuth } from "@/context/auth-context";
import { submitAttempt } from "@/lib/api";
import { tapHaptic, successHaptic } from "@/lib/haptics";
import { recordGuestAttempt } from "@/lib/storage";
import {
  fetchLessonDetail,
  fetchLessonsBySkill,
  fetchLessonsBySkillPromise,
} from "@/services/lessonApi";
import { colors } from "@/styles/home";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import type { ApiLessonDetail, ApiLessonSummary } from "@/lib/api";

type Skill = "reading" | "listening";

type Props = {
  skill: Skill;
  title: string;
};

function AudioPlayer({ url }: { url: string }) {
  const player = useVideoPlayer(url, (p) => {
    p.loop = false;
  });

  return (
    <View style={styles.audioBox}>
      <VideoView player={player} style={styles.audioHiddenVideo} contentFit="contain" nativeControls={false} />
      <Pressable
        style={styles.audioButton}
        onPress={() => {
          tapHaptic();
          player.play();
        }}
      >
        <Ionicons name="play" size={18} color={colors.white} />
        <Text style={styles.audioText}>Putar audio</Text>
      </Pressable>
    </View>
  );
}

export default function LessonPractice({ skill, title }: Props) {
  const { user, updateUser } = useAuth();

  const [lessons, setLessons] = useState<ApiLessonSummary[]>([]);
  const [lesson, setLesson] = useState<ApiLessonDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingLesson, setLoadingLesson] = useState(false);
  const [error, setError] = useState("");
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const [score, setScore] = useState(0);
  const [xpGained, setXpGained] = useState<number | null>(null);
  const [resultMessage, setResultMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const startedAtRef = useRef<number>(Date.now());

  const loadLessons = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchLessonsBySkill(skill);
      setLessons(data);
    } catch (e: any) {
      setError(e?.message ?? "Gagal memuat lesson.");
    } finally {
      setLoading(false);
    }
  }, [skill]);

  useEffect(() => {
    void loadLessons();
  }, [loadLessons]);

  const reloadLessons = () => {
    setLoading(true);
    setError("");
    fetchLessonsBySkillPromise(skill)
      .then((data) => setLessons(data))
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  };

  const openLesson = async (summary: ApiLessonSummary) => {
    setLoadingLesson(true);
    setError("");
    try {
      const detail = await fetchLessonDetail(summary.id);
      setLesson(detail);
      setQuestionIndex(0);
      setSelectedOptionId(null);
      setCorrectCount(0);
      setFinished(false);
      setScore(0);
      setXpGained(null);
      setResultMessage("");
      startedAtRef.current = Date.now();
    } catch (e: any) {
      setError(e?.message ?? "Gagal memuat soal.");
    } finally {
      setLoadingLesson(false);
    }
  };

  const currentQuestion = lesson?.questions[questionIndex];
  const totalQuestions = lesson?.questions.length ?? 0;

  const finishLesson = async (finalCorrect: number) => {
    if (!lesson) return;

    const finalScore = totalQuestions > 0 ? Math.round((finalCorrect / totalQuestions) * 100) : 0;
    const durationSeconds = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));

    setScore(finalScore);
    setFinished(true);
    setSubmitting(true);
    setResultMessage("");
    successHaptic();

    try {
      if (user) {
        const result = await submitAttempt({
          lesson_id: lesson.id,
          score: finalScore,
          duration_seconds: durationSeconds,
        });
        setXpGained(result.xp_gained);
        updateUser(result.user);
        setResultMessage(`+${result.xp_gained} XP • Streak ${result.user.streak} hari`);
      } else {
        const guest = await recordGuestAttempt({
          lesson_id: lesson.id,
          score: finalScore,
          duration_seconds: durationSeconds,
        });
        setXpGained(10 + finalScore);
        setResultMessage(`Mode guest: progres disimpan di HP • total ${guest.xp} XP`);
      }
    } catch (e: any) {
      setResultMessage(`Gagal mengirim hasil ke server: ${e?.message ?? "Coba lagi."}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = () => {
    if (selectedOptionId === null || !currentQuestion) return;

    const chosen = currentQuestion.options.find((option) => option.id === selectedOptionId);
    const nextCorrect = correctCount + (chosen?.is_correct ? 1 : 0);

    setCorrectCount(nextCorrect);

    if (questionIndex + 1 >= totalQuestions) {
      void finishLesson(nextCorrect);
      return;
    }

    setQuestionIndex((index) => index + 1);
    setSelectedOptionId(null);
  };

  const restartLesson = () => {
    if (!lesson) return;
    setQuestionIndex(0);
    setSelectedOptionId(null);
    setCorrectCount(0);
    setFinished(false);
    setScore(0);
    setXpGained(null);
    setResultMessage("");
    startedAtRef.current = Date.now();
  };

  const backToList = () => {
    setLesson(null);
    setError("");
    setFinished(false);
  };

  const handleBack = () => {
    if (lesson) backToList();
    else if (router.canGoBack()) router.back();
    else router.replace("/(tabs)/home" as any);
  };

  return (
    <View style={styles.container}>
      <Pressable onPress={handleBack} hitSlop={12} style={styles.back}>
        <Ionicons name="arrow-back" size={26} color={colors.white} />
      </Pressable>

      <View style={styles.headingRow}>
        <Text style={styles.heading}>{title}</Text>
        {!lesson && !loading && (
          <Pressable onPress={reloadLessons} style={styles.refreshBtn}>
            <Ionicons name="refresh" size={16} color={colors.white} />
            <Text style={styles.refreshText}>Muat ulang</Text>
          </Pressable>
        )}
      </View>

      {loading && <ActivityIndicator size="large" color={colors.primary} style={styles.center} />}

      {!!error && !lesson && (
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>
          <Pressable onPress={loadLessons} style={styles.primaryBtnSmall}>
            <Text style={styles.primaryText}>Coba lagi</Text>
          </Pressable>
        </View>
      )}

      {!loading && !error && !lesson && (
        <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
          {lessons.length === 0 ? (
            <Text style={styles.empty}>Belum ada lesson {skill}.</Text>
          ) : (
            lessons.map((item) => (
              <Pressable
                key={item.id}
                style={styles.lessonCard}
                onPress={() => void openLesson(item)}
                disabled={loadingLesson}
              >
                <View style={styles.lessonIcon}>
                  <Ionicons
                    name={skill === "reading" ? "book-outline" : "headset-outline"}
                    size={24}
                    color={colors.white}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.lessonTitle}>{item.title}</Text>
                  <Text style={styles.lessonMeta}>
                    {item.skill} • Level {item.level} • {item.questions_count ?? 0} soal
                  </Text>
                </View>
                {loadingLesson ? (
                  <ActivityIndicator color={colors.primary} />
                ) : (
                  <Ionicons name="chevron-forward" size={22} color={colors.muted} />
                )}
              </Pressable>
            ))
          )}
        </ScrollView>
      )}

      {lesson && !finished && currentQuestion && (
        <ScrollView contentContainerStyle={styles.quizContent} showsVerticalScrollIndicator={false}>
          <View style={styles.progressRow}>
            <Text style={styles.progressText}>
              Soal {questionIndex + 1} / {totalQuestions}
            </Text>
            <Text style={styles.lessonMeta}>
              {lesson.title} • Level {lesson.level}
            </Text>
          </View>

          {!!currentQuestion.passage && (
            <View style={styles.passageCard}>
              <Text style={styles.passageText}>{currentQuestion.passage}</Text>
            </View>
          )}

          {!!currentQuestion.audio_url && <AudioPlayer url={currentQuestion.audio_url} />}

          <Text style={styles.prompt}>{currentQuestion.prompt}</Text>

          {currentQuestion.options.map((option) => {
            const selected = selectedOptionId === option.id;
            return (
              <Pressable
                key={option.id}
                style={[styles.option, selected && styles.optionSelected]}
                onPress={() => {
                  setSelectedOptionId(option.id);
                  tapHaptic();
                }}
              >
                <View style={[styles.radio, selected && styles.radioSelected]} />
                <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
                  {option.text}
                </Text>
              </Pressable>
            );
          })}

          <Pressable
            style={[styles.primaryBtn, selectedOptionId === null && styles.disabled]}
            onPress={handleNext}
            disabled={selectedOptionId === null}
          >
            <Text style={styles.primaryText}>
              {questionIndex + 1 >= totalQuestions ? "Selesai" : "Selanjutnya"}
            </Text>
          </Pressable>
        </ScrollView>
      )}

      {lesson && finished && (
        <ScrollView contentContainerStyle={styles.resultContent} showsVerticalScrollIndicator={false}>
          <View style={styles.resultCard}>
            <Ionicons name="trophy" size={54} color="#FFD166" />
            <Text style={styles.resultTitle}>Latihan selesai!</Text>
            <Text style={styles.scoreText}>{score}</Text>
            <Text style={styles.resultSub}>Skor kamu (0-100)</Text>
            <Text style={styles.resultSub}>
              {correctCount} dari {totalQuestions} jawaban benar
            </Text>

            {xpGained !== null && (
              <View style={styles.xpBadge}>
                <Text style={styles.xpText}>+{xpGained} XP</Text>
              </View>
            )}

            {submitting ? (
              <ActivityIndicator color={colors.primary} style={{ marginTop: 16 }} />
            ) : (
              !!resultMessage && <Text style={styles.resultMessage}>{resultMessage}</Text>
            )}

            <Pressable style={styles.primaryBtn} onPress={restartLesson}>
              <Text style={styles.primaryText}>Ulangi lesson</Text>
            </Pressable>
            <Pressable style={styles.secondaryBtn} onPress={backToList}>
              <Text style={styles.secondaryText}>Pilih lesson lain</Text>
            </Pressable>
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingTop: 56, paddingHorizontal: 20 },
  back: { marginBottom: 10, alignSelf: "flex-start" },
  headingRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  heading: { fontFamily: "Poppins_700Bold", fontSize: 28, color: colors.white },
  refreshBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.primary,
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  refreshText: { fontFamily: "Poppins_600SemiBold", color: colors.white, fontSize: 12 },
  center: { marginTop: 80, alignItems: "center" },
  error: { fontFamily: "Poppins_400Regular", color: "#FF6B6B", textAlign: "center" },
  listContent: { paddingBottom: 40, gap: 12, paddingTop: 16 },
  empty: { fontFamily: "Poppins_400Regular", color: colors.muted, textAlign: "center", marginTop: 40 },
  lessonCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
  },
  lessonIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: "#4A57E0",
    alignItems: "center",
    justifyContent: "center",
  },
  lessonTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 17, color: colors.white },
  lessonMeta: { fontFamily: "Poppins_400Regular", fontSize: 12, color: colors.muted, marginTop: 2 },
  quizContent: { paddingBottom: 40, paddingTop: 12 },
  progressRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 },
  progressText: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: colors.primaryLight },
  passageCard: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
  },
  passageText: { fontFamily: "Poppins_400Regular", fontSize: 14, lineHeight: 22, color: colors.white },
  audioBox: { flexDirection: "row", alignItems: "center", marginBottom: 14 },
  audioHiddenVideo: { width: 0, height: 0 },
  audioButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#4A57E0",
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 18,
  },
  audioText: { fontFamily: "Poppins_600SemiBold", color: colors.white, fontSize: 13 },
  prompt: { fontFamily: "Poppins_600SemiBold", fontSize: 17, color: colors.white, marginBottom: 14, lineHeight: 24 },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1.5,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  optionSelected: { backgroundColor: "#8E97FD", borderColor: "#FFFFFF" },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.muted,
  },
  radioSelected: { borderColor: colors.white, backgroundColor: colors.white },
  optionText: { flex: 1, fontFamily: "Poppins_400Regular", color: colors.white, fontSize: 14, lineHeight: 20 },
  optionTextSelected: { fontFamily: "Poppins_600SemiBold", color: "#070D33" },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 14,
  },
  primaryBtnSmall: {
    backgroundColor: colors.primary,
    borderRadius: 999,
    paddingVertical: 10,
    paddingHorizontal: 24,
    marginTop: 16,
  },
  primaryText: { fontFamily: "Poppins_600SemiBold", color: colors.white, fontSize: 15 },
  disabled: { opacity: 0.45 },
  resultContent: { paddingTop: 24, paddingBottom: 40 },
  resultCard: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 24,
    padding: 24,
  },
  resultTitle: { fontFamily: "Poppins_700Bold", fontSize: 22, color: colors.white, marginTop: 10 },
  scoreText: { fontFamily: "Poppins_700Bold", fontSize: 56, color: colors.primaryLight, marginTop: 4 },
  resultSub: { fontFamily: "Poppins_400Regular", fontSize: 13, color: colors.muted, marginTop: 2 },
  xpBadge: {
    backgroundColor: "#FFD166",
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 18,
    marginTop: 16,
  },
  xpText: { fontFamily: "Poppins_700Bold", color: "#3B2A0A", fontSize: 16 },
  resultMessage: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: colors.muted,
    textAlign: "center",
    marginTop: 12,
  },
  secondaryBtn: { marginTop: 14, paddingVertical: 8 },
  secondaryText: { fontFamily: "Poppins_600SemiBold", color: colors.primaryLight, fontSize: 14 },
});
