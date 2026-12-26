import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { DifficultyBadge } from "@/components/admin/AdminBadges";
import { confirmAction, showNotice } from "@/lib/confirm";
import { successHaptic, tapHaptic } from "@/lib/haptics";
import {
  createLesson,
  deleteLesson,
  getLessonById,
  listQuestions,
  updateLesson,
} from "@/services/adminApi";
import { adminColors, adminStyles as s } from "@/styles/admin";
import {
  LESSON_STATUSES,
  SKILL_CATEGORIES,
  TARGET_BANDS,
  type LessonStatus,
  type Question,
  type SkillCategory,
} from "@/types/admin";

export default function AdminLessonFormScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const isNew = !id || id === "new";

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<SkillCategory>("reading");
  const [targetBand, setTargetBand] = useState<string>("6.5");
  const [durationMinutes, setDurationMinutes] = useState("10");
  const [orderIndex, setOrderIndex] = useState("1");
  const [status, setStatus] = useState<LessonStatus>("draft");
  const [description, setDescription] = useState("");
  const [questions, setQuestions] = useState<Question[]>([]);

  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadLesson = useCallback(async () => {
    if (isNew || !id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setFormError(null);
    try {
      const [lesson, lessonQuestions] = await Promise.all([getLessonById(id), listQuestions(id)]);
      if (!lesson) {
        setFormError("Lesson tidak ditemukan.");
        return;
      }
      setTitle(lesson.title);
      setCategory(lesson.category);
      setTargetBand(lesson.targetBand);
      setDurationMinutes(String(lesson.durationMinutes));
      setOrderIndex(String(lesson.orderIndex));
      setStatus(lesson.status);
      setDescription(lesson.description);
      setQuestions(lessonQuestions);
    } catch (e: any) {
      setFormError(e?.message ?? "Gagal memuat detail lesson.");
    } finally {
      setLoading(false);
    }
  }, [id, isNew]);

  useFocusEffect(
    useCallback(() => {
      loadLesson();
    }, [loadLesson]),
  );

  const handleSave = async () => {
    const cleanTitle = title.trim();
    const durationNum = Number.parseInt(durationMinutes, 10);
    const orderNum = Number.parseInt(orderIndex, 10);

    if (!cleanTitle) {
      setFormError("Judul lesson wajib diisi.");
      return;
    }
    if (!Number.isFinite(durationNum) || durationNum <= 0) {
      setFormError("Durasi belajar harus berupa angka lebih dari 0 menit.");
      return;
    }
    if (!Number.isFinite(orderNum) || orderNum <= 0) {
      setFormError("Urutan harus berupa angka mulai dari 1.");
      return;
    }

    setFormError(null);
    setSaving(true);
    try {
      const payload = {
        title: cleanTitle,
        category,
        targetBand,
        durationMinutes: durationNum,
        orderIndex: orderNum,
        status,
        description: description.trim(),
      };

      if (isNew) {
        await createLesson(payload);
        successHaptic();
        showNotice("Berhasil", "Lesson baru berhasil ditambahkan.", () => router.back());
      } else {
        await updateLesson(id, payload);
        successHaptic();
        showNotice("Tersimpan", "Perubahan lesson berhasil disimpan.", () => router.back());
      }
    } catch (e: any) {
      setFormError(e?.message ?? "Gagal menyimpan lesson.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (isNew || !id) return;
    confirmAction(
      "Hapus Lesson?",
      `Lesson "${title}"${questions.length > 0 ? ` beserta ${questions.length} soal terkait` : ""} akan dihapus permanen.`,
      "Hapus",
      async () => {
        setSaving(true);
        try {
          await deleteLesson(id);
          successHaptic();
          router.back();
        } catch (e: any) {
          setFormError(e?.message ?? "Gagal menghapus lesson.");
          setSaving(false);
        }
      },
      true,
    );
  };

  return (
    <KeyboardAvoidingView
      style={s.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <AdminHeader
        title={isNew ? "Tambah Lesson" : "Edit Lesson"}
        subtitle={isNew ? "Buat modul belajar baru" : `ID: ${id}`}
      />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={adminColors.primary} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={[s.content, { paddingBottom: Math.max(insets.bottom, 16) + 32 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={s.card}>
            <Text style={[s.inputLabel, { marginTop: 0 }]}>Judul Lesson *</Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Contoh: Skimming & Scanning Paragraf"
              placeholderTextColor={adminColors.subtle}
              style={s.input}
            />

            <Text style={s.inputLabel}>Kategori Skill *</Text>
            <View style={s.chipRow}>
              {SKILL_CATEGORIES.map((cat) => (
                <Pressable
                  key={cat.value}
                  onPress={() => {
                    tapHaptic();
                    setCategory(cat.value);
                  }}
                  style={[s.chip, category === cat.value && s.chipActive]}
                >
                  <Ionicons
                    name={cat.icon}
                    size={13}
                    color={category === cat.value ? adminColors.text : cat.color}
                  />
                  <Text style={[s.chipText, category === cat.value && s.chipTextActive]}>{cat.label}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={s.inputLabel}>Target Band</Text>
            <View style={s.chipRow}>
              {TARGET_BANDS.map((band) => (
                <Pressable
                  key={band}
                  onPress={() => setTargetBand(band)}
                  style={[s.chip, targetBand === band && s.chipActive]}
                >
                  <Text style={[s.chipText, targetBand === band && s.chipTextActive]}>{band}</Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.row}>
              <View style={styles.half}>
                <Text style={s.inputLabel}>Durasi (menit) *</Text>
                <TextInput
                  value={durationMinutes}
                  onChangeText={setDurationMinutes}
                  keyboardType="number-pad"
                  placeholder="10"
                  placeholderTextColor={adminColors.subtle}
                  style={s.input}
                />
              </View>
              <View style={styles.half}>
                <Text style={s.inputLabel}>Urutan *</Text>
                <TextInput
                  value={orderIndex}
                  onChangeText={setOrderIndex}
                  keyboardType="number-pad"
                  placeholder="1"
                  placeholderTextColor={adminColors.subtle}
                  style={s.input}
                />
              </View>
            </View>

            <Text style={s.inputLabel}>Status Publikasi</Text>
            <View style={s.chipRow}>
              {LESSON_STATUSES.map((st) => (
                <Pressable
                  key={st.value}
                  onPress={() => {
                    tapHaptic();
                    setStatus(st.value);
                  }}
                  style={[
                    s.chip,
                    status === st.value && {
                      backgroundColor: `${st.color}22`,
                      borderColor: st.color,
                    },
                  ]}
                >
                  <View style={[styles.dot, { backgroundColor: st.color }]} />
                  <Text
                    style={[
                      s.chipText,
                      status === st.value && { color: st.color },
                    ]}
                  >
                    {st.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={s.inputLabel}>Deskripsi Singkat</Text>
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Jelaskan tujuan dan materi yang dipelajari pada lesson ini..."
              placeholderTextColor={adminColors.subtle}
              multiline
              style={[s.input, s.inputMultiline]}
            />

            {formError ? <Text style={s.errorText}>{formError}</Text> : null}

            <View style={styles.buttonStack}>
              <Pressable
                onPress={handleSave}
                disabled={saving}
                style={[s.primaryBtn, saving && s.primaryBtnDisabled]}
              >
                {saving ? (
                  <ActivityIndicator size="small" color={adminColors.text} />
                ) : (
                  <Ionicons name="save-outline" size={18} color={adminColors.text} />
                )}
                <Text style={s.primaryBtnText}>
                  {saving ? "Menyimpan..." : isNew ? "Simpan Lesson" : "Simpan Perubahan"}
                </Text>
              </Pressable>

              {!isNew ? (
                <Pressable onPress={handleDelete} disabled={saving} style={s.dangerBtn}>
                  <Ionicons name="trash-outline" size={18} color={adminColors.danger} />
                  <Text style={s.dangerBtnText}>Hapus Lesson</Text>
                </Pressable>
              ) : null}
            </View>
          </View>

          {/* Daftar soal milik lesson ini */}
          {!isNew ? (
            <View style={styles.questionsSection}>
              <View style={styles.sectionHeader}>
                <Text style={[s.sectionLabel, { marginTop: 0, marginBottom: 0 }]}>
                  Soal di Lesson Ini ({questions.length})
                </Text>
                <Pressable
                  onPress={() => router.push(`/admin/questions/new?lessonId=${encodeURIComponent(id)}` as any)}
                  style={s.ghostBtn}
                >
                  <Ionicons name="add" size={16} color={adminColors.primary} />
                  <Text style={[s.ghostBtnText, { color: adminColors.primary }]}>Tambah Soal</Text>
                </Pressable>
              </View>

              {questions.length === 0 ? (
                <View style={s.emptyState}>
                  <Ionicons name="help-circle-outline" size={26} color={adminColors.muted} />
                  <Text style={s.emptySubtitle}>Belum ada soal pada lesson ini.</Text>
                </View>
              ) : (
                questions.map((q) => (
                  <Pressable
                    key={q.id}
                    onPress={() => router.push(`/admin/questions/${q.id}` as any)}
                    style={styles.qRow}
                  >
                    <View style={{ flex: 1, gap: 4 }}>
                      <Text style={styles.qPrompt} numberOfLines={2}>
                        #{q.orderIndex} · {q.prompt}
                      </Text>
                      <View style={styles.qMeta}>
                        <DifficultyBadge difficulty={q.difficulty} />
                        <Text style={styles.qKey}>Kunci: {q.correctOption}</Text>
                      </View>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={adminColors.muted} />
                  </Pressable>
                ))
              )}
            </View>
          ) : null}
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  row: {
    flexDirection: "row",
    gap: 12,
  },
  half: {
    flex: 1,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  buttonStack: {
    gap: 10,
    marginTop: 22,
  },
  questionsSection: {
    marginTop: 22,
    gap: 10,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  qRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: adminColors.card,
    borderWidth: 1,
    borderColor: adminColors.border,
    borderRadius: 16,
    padding: 14,
  },
  qPrompt: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 13.5,
    color: adminColors.text,
  },
  qMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  qKey: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 11.5,
    color: adminColors.success,
  },
});
