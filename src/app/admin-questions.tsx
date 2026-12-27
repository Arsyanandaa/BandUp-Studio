import { useAuth } from "@/context/auth-context";
import {
  createQuestion,
  deleteQuestion,
  getLesson,
  getLessons,
  updateQuestion,
  type ApiLessonSummary,
  type ApiQuestion,
  type QuestionInput,
} from "@/lib/api";
import { successHaptic } from "@/lib/haptics";
import { colors } from "@/styles/home";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

type OptionDraft = { text: string; is_correct: boolean };

const OPTION_SLOTS = 4;

function emptyOptions(): OptionDraft[] {
  return Array.from({ length: OPTION_SLOTS }, (_, index) => ({
    text: "",
    is_correct: index === 0,
  }));
}

export default function AdminQuestionsScreen() {
  const { user } = useAuth();
  const [lessons, setLessons] = useState<ApiLessonSummary[]>([]);
  const [lessonId, setLessonId] = useState<number | null>(null);
  const [questions, setQuestions] = useState<ApiQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [editingId, setEditingId] = useState<number | null>(null);
  const [prompt, setPrompt] = useState("");
  const [passage, setPassage] = useState("");
  const [audioUrl, setAudioUrl] = useState("");
  const [options, setOptions] = useState<OptionDraft[]>(emptyOptions());

  const resetForm = useCallback(() => {
    setEditingId(null);
    setPrompt("");
    setPassage("");
    setAudioUrl("");
    setOptions(emptyOptions());
  }, []);

  const loadQuestions = useCallback(async (id: number) => {
    setLoadingQuestions(true);
    setError("");
    try {
      const detail = await getLesson(id);
      setQuestions(detail.questions ?? []);
    } catch (e: any) {
      setError(e?.message ?? "Gagal memuat soal.");
      setQuestions([]);
    } finally {
      setLoadingQuestions(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      if (user?.role !== "admin") {
        setLoading(false);
        return;
      }
      try {
        const data = await getLessons();
        if (!active) return;
        setLessons(data);
        if (data.length > 0) {
          setLessonId(data[0].id);
          const detail = await getLesson(data[0].id);
          if (active) setQuestions(detail.questions ?? []);
        }
      } catch (e: any) {
        if (active) setError(e?.message ?? "Gagal memuat lesson.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user?.role]);

  const selectLesson = async (id: number) => {
    if (id === lessonId) return;
    setLessonId(id);
    setMessage("");
    resetForm();
    await loadQuestions(id);
  };

  const startEdit = (question: ApiQuestion) => {
    setEditingId(question.id);
    setPrompt(question.prompt ?? "");
    setPassage(question.passage ?? "");
    setAudioUrl(question.audio_url ?? "");
    const drafts: OptionDraft[] = question.options.slice(0, OPTION_SLOTS).map((option) => ({
      text: option.text,
      is_correct: option.is_correct,
    }));
    while (drafts.length < OPTION_SLOTS) {
      drafts.push({ text: "", is_correct: false });
    }
    if (!drafts.some((option) => option.is_correct)) drafts[0].is_correct = true;
    setOptions(drafts);
    setMessage("");
  };

  const markCorrect = (index: number) => {
    setOptions((prev) => prev.map((option, i) => ({ ...option, is_correct: i === index })));
  };

  const updateOptionText = (index: number, text: string) => {
    setOptions((prev) => prev.map((option, i) => (i === index ? { ...option, text } : option)));
  };

  const handleSave = async () => {
    if (!lessonId) return;
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt) {
      Alert.alert("Validasi", "Prompt soal wajib diisi.");
      return;
    }

    const filledOptions = options
      .map((option) => ({ text: option.text.trim(), is_correct: option.is_correct }))
      .filter((option) => option.text.length > 0);

    if (filledOptions.length < 2) {
      Alert.alert("Validasi", "Isi minimal 2 opsi jawaban.");
      return;
    }
    if (!filledOptions.some((option) => option.is_correct)) {
      Alert.alert("Validasi", "Tandai salah satu opsi sebagai jawaban benar.");
      return;
    }

    const payload: QuestionInput = {
      lesson_id: lessonId,
      passage: passage.trim() || null,
      audio_url: audioUrl.trim() || null,
      prompt: trimmedPrompt,
      options: filledOptions,
    };

    setSaving(true);
    setError("");
    setMessage("");
    try {
      if (editingId != null) {
        await updateQuestion(editingId, payload);
        setMessage("Soal berhasil diperbarui.");
      } else {
        await createQuestion(payload);
        setMessage("Soal berhasil ditambahkan.");
      }
      successHaptic();
      resetForm();
      await loadQuestions(lessonId);
    } catch (e: any) {
      const firstFieldError = e?.errors ? Object.values(e.errors as Record<string, string[]>)[0]?.[0] : null;
      Alert.alert("Gagal menyimpan soal", firstFieldError ?? e?.message ?? "Coba lagi.");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = (question: ApiQuestion) => {
    Alert.alert("Hapus soal?", question.prompt, [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        style: "destructive",
        onPress: async () => {
          if (!lessonId) return;
          try {
            await deleteQuestion(question.id);
            setMessage("Soal berhasil dihapus.");
            if (editingId === question.id) resetForm();
            await loadQuestions(lessonId);
          } catch (e: any) {
            Alert.alert("Gagal menghapus soal", e?.message ?? "Coba lagi.");
          }
        },
      },
    ]);
  };

  if (user?.role !== "admin") {
    return (
      <View style={[styles.container, styles.center]}>
        <Ionicons name="lock-closed-outline" size={48} color={colors.muted} />
        <Text style={styles.infoText}>Halaman ini khusus admin.</Text>
        <Pressable style={styles.secondaryBtn} onPress={() => router.back()}>
          <Text style={styles.secondaryText}>Kembali</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="arrow-back" size={26} color={colors.white} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.heading}>Kelola Soal</Text>
            <Text style={styles.subheading}>Tambah, ubah, dan hapus soal latihan</Text>
          </View>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
        ) : (
          <>
            <Text style={styles.label}>Pilih Lesson</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              {lessons.map((lesson) => {
                const active = lesson.id === lessonId;
                return (
                  <Pressable
                    key={lesson.id}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => void selectLesson(lesson.id)}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {lesson.title} ({lesson.skill})
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {!!error && <Text style={styles.error}>{error}</Text>}
            {!!message && <Text style={styles.success}>{message}</Text>}

            <View style={styles.card}>
              <Text style={styles.cardTitle}>{editingId != null ? "Edit Soal" : "Tambah Soal"}</Text>

              <Text style={styles.inputLabel}>Prompt *</Text>
              <TextInput
                style={[styles.input, styles.textAreaSmall]}
                value={prompt}
                onChangeText={setPrompt}
                placeholder="Tulis pertanyaan..."
                placeholderTextColor="#6B75A8"
                multiline
              />

              <Text style={styles.inputLabel}>Passage (opsional)</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={passage}
                onChangeText={setPassage}
                placeholder="Teks bacaan untuk soal reading..."
                placeholderTextColor="#6B75A8"
                multiline
              />

              <Text style={styles.inputLabel}>Audio URL (opsional)</Text>
              <TextInput
                style={styles.input}
                value={audioUrl}
                onChangeText={setAudioUrl}
                placeholder="https://..."
                placeholderTextColor="#6B75A8"
                autoCapitalize="none"
              />

              <Text style={styles.inputLabel}>Options (minimal 2, pilih satu jawaban benar)</Text>
              {options.map((option, index) => (
                <View key={index} style={styles.optionRow}>
                  <Pressable
                    onPress={() => markCorrect(index)}
                    style={[styles.radio, option.is_correct && styles.radioActive]}
                    hitSlop={8}
                  >
                    {option.is_correct && <View style={styles.radioDot} />}
                  </Pressable>
                  <TextInput
                    style={[styles.input, styles.optionInput]}
                    value={option.text}
                    onChangeText={(text) => updateOptionText(index, text)}
                    placeholder={`Opsi ${index + 1}`}
                    placeholderTextColor="#6B75A8"
                  />
                </View>
              ))}

              <View style={styles.formActions}>
                <Pressable
                  style={[styles.primaryBtn, saving && styles.disabled]}
                  onPress={() => void handleSave()}
                  disabled={saving}
                >
                  <Text style={styles.primaryText}>
                    {saving ? "Menyimpan..." : editingId != null ? "Simpan Perubahan" : "Tambah Soal"}
                  </Text>
                </Pressable>
                {editingId != null && (
                  <Pressable style={styles.secondaryBtnSmall} onPress={resetForm}>
                    <Text style={styles.secondaryText}>Batal Edit</Text>
                  </Pressable>
                )}
              </View>
            </View>

            <Text style={styles.sectionTitle}>Daftar Soal ({questions.length})</Text>
            {loadingQuestions ? (
              <ActivityIndicator color={colors.primary} style={{ marginTop: 16 }} />
            ) : questions.length === 0 ? (
              <Text style={styles.emptyText}>Belum ada soal untuk lesson ini.</Text>
            ) : (
              questions.map((question) => (
                <View key={question.id} style={styles.questionCard}>
                  <Text style={styles.questionPrompt}>{question.prompt}</Text>
                  {!!question.passage && (
                    <Text style={styles.questionMeta} numberOfLines={2}>
                      Passage: {question.passage}
                    </Text>
                  )}
                  {!!question.audio_url && (
                    <Text style={styles.questionMeta} numberOfLines={1}>
                      Audio: {question.audio_url}
                    </Text>
                  )}
                  {question.options.map((option) => (
                    <View key={option.id} style={styles.optionPreviewRow}>
                      <Ionicons
                        name={option.is_correct ? "checkmark-circle" : "ellipse-outline"}
                        size={16}
                        color={option.is_correct ? "#3BD671" : colors.muted}
                      />
                      <Text style={styles.optionPreviewText}>{option.text}</Text>
                    </View>
                  ))}
                  <View style={styles.questionActions}>
                    <Pressable style={styles.actionBtn} onPress={() => startEdit(question)}>
                      <Ionicons name="pencil" size={16} color={colors.white} />
                      <Text style={styles.actionText}>Edit</Text>
                    </Pressable>
                    <Pressable
                      style={[styles.actionBtn, styles.deleteBtn]}
                      onPress={() => confirmDelete(question)}
                    >
                      <Ionicons name="trash" size={16} color={colors.white} />
                      <Text style={styles.actionText}>Hapus</Text>
                    </Pressable>
                  </View>
                </View>
              ))
            )}
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingTop: 56 },
  center: { alignItems: "center", justifyContent: "center", padding: 24 },
  infoText: { color: colors.muted, marginTop: 12, fontSize: 15 },
  content: { paddingHorizontal: 20, paddingBottom: 60 },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 },
  heading: { fontFamily: "Poppins_700Bold", fontSize: 26, color: colors.white },
  subheading: { fontFamily: "Poppins_400Regular", fontSize: 12, color: colors.muted, marginTop: 2 },
  loader: { marginTop: 60 },
  label: { fontFamily: "Poppins_600SemiBold", fontSize: 13, color: colors.white, marginBottom: 8 },
  chipRow: { gap: 8, paddingBottom: 14 },
  chip: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.white },
  chipText: { fontFamily: "Poppins_400Regular", fontSize: 12, color: colors.muted },
  chipTextActive: { fontFamily: "Poppins_600SemiBold", color: colors.white },
  error: { color: "#FF6B6B", fontFamily: "Poppins_400Regular", fontSize: 13, marginBottom: 10 },
  success: { color: "#3BD671", fontFamily: "Poppins_400Regular", fontSize: 13, marginBottom: 10 },
  card: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
    marginBottom: 20,
  },
  cardTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 17, color: colors.white, marginBottom: 8 },
  inputLabel: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: colors.muted,
    marginTop: 10,
    marginBottom: 6,
  },
  input: {
    backgroundColor: "#07103A",
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.white,
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
  },
  textArea: { minHeight: 90, textAlignVertical: "top" },
  textAreaSmall: { minHeight: 60, textAlignVertical: "top" },
  optionRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 8 },
  optionInput: { flex: 1 },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.muted,
    alignItems: "center",
    justifyContent: "center",
  },
  radioActive: { borderColor: "#3BD671" },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: "#3BD671" },
  formActions: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 16 },
  primaryBtn: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: "center",
  },
  primaryText: { fontFamily: "Poppins_600SemiBold", color: colors.white, fontSize: 14 },
  disabled: { opacity: 0.5 },
  secondaryBtn: {
    marginTop: 14,
    paddingVertical: 10,
    paddingHorizontal: 22,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  secondaryBtnSmall: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  secondaryText: { fontFamily: "Poppins_600SemiBold", color: colors.primaryLight, fontSize: 13 },
  sectionTitle: { fontFamily: "Poppins_600SemiBold", fontSize: 16, color: colors.white, marginBottom: 10 },
  emptyText: { fontFamily: "Poppins_400Regular", color: colors.muted, fontSize: 13 },
  questionCard: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
  },
  questionPrompt: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: colors.white },
  questionMeta: { fontFamily: "Poppins_400Regular", fontSize: 12, color: colors.muted, marginTop: 4 },
  optionPreviewRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 },
  optionPreviewText: { flex: 1, fontFamily: "Poppins_400Regular", fontSize: 12, color: colors.white },
  questionActions: { flexDirection: "row", gap: 8, marginTop: 12 },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#4A57E0",
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  deleteBtn: { backgroundColor: "#B93A4B" },
  actionText: { fontFamily: "Poppins_600SemiBold", color: colors.white, fontSize: 12 },
});
