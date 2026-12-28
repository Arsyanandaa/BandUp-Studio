import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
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
import { confirmAction, showNotice } from "@/lib/confirm";
import { successHaptic, tapHaptic } from "@/lib/haptics";
import {
  createQuestion,
  deleteQuestion,
  getQuestionById,
  listLessons,
  updateQuestion,
} from "@/services/adminApi";
import { adminColors, adminStyles as s } from "@/styles/admin";
import {
  DIFFICULTIES,
  OPTION_KEYS,
  type Difficulty,
  type Lesson,
  type OptionKey,
} from "@/types/admin";

export default function AdminQuestionFormScreen() {
  const { id, lessonId: initialLessonId } = useLocalSearchParams<{
    id: string;
    lessonId?: string;
  }>();
  const insets = useSafeAreaInsets();
  const isNew = !id || id === "new";

  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [lessonId, setLessonId] = useState<string>(initialLessonId ?? "");
  const [prompt, setPrompt] = useState("");
  const [passage, setPassage] = useState("");
  const [options, setOptions] = useState<Record<OptionKey, string>>({
    A: "",
    B: "",
    C: "",
    D: "",
  });
  const [correctOption, setCorrectOption] = useState<OptionKey>("A");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [orderIndex, setOrderIndex] = useState("1");
  const [explanation, setExplanation] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setFormError(null);
      try {
        const allLessons = await listLessons();
        if (!active) return;
        setLessons(allLessons);

        if (isNew) {
          setLessonId((prev) => prev || initialLessonId || allLessons[0]?.id || "");
        } else if (id) {
          const found = await getQuestionById(id);
          if (!active) return;
          if (!found) {
            setFormError("Soal tidak ditemukan.");
            return;
          }
          setLessonId(found.lessonId);
          setPrompt(found.prompt);
          setPassage(found.passage);
          setOptions({ ...found.options });
          setCorrectOption(found.correctOption);
          setDifficulty(found.difficulty);
          setOrderIndex(String(found.orderIndex));
          setExplanation(found.explanation);
        }
      } catch (e: any) {
        if (active) setFormError(e?.message ?? "Gagal memuat data soal.");
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [id, initialLessonId, isNew]);

  const setOptionValue = (key: OptionKey, value: string) => {
    setOptions((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    const cleanPrompt = prompt.trim();
    const orderNum = Number.parseInt(orderIndex, 10);

    if (!lessonId) {
      setFormError("Pilih lesson terlebih dahulu (buat lesson dulu jika belum ada).");
      return;
    }
    if (!cleanPrompt) {
      setFormError("Pertanyaan soal wajib diisi.");
      return;
    }
    for (const key of OPTION_KEYS) {
      if (!options[key].trim()) {
        setFormError(`Opsi ${key} wajib diisi.`);
        return;
      }
    }
    if (!Number.isFinite(orderNum) || orderNum <= 0) {
      setFormError("Urutan soal harus berupa angka mulai dari 1.");
      return;
    }

    setFormError(null);
    setSaving(true);
    try {
      const payload = {
        lessonId,
        prompt: cleanPrompt,
        passage: passage.trim(),
        options: {
          A: options.A.trim(),
          B: options.B.trim(),
          C: options.C.trim(),
          D: options.D.trim(),
        },
        correctOption,
        explanation: explanation.trim(),
        difficulty,
        orderIndex: orderNum,
      };

      if (isNew) {
        await createQuestion(payload);
        successHaptic();
        showNotice("Berhasil", "Soal baru berhasil ditambahkan.", () => router.back());
      } else {
        await updateQuestion(id, payload);
        successHaptic();
        showNotice("Tersimpan", "Perubahan soal berhasil disimpan.", () => router.back());
      }
    } catch (e: any) {
      setFormError(e?.message ?? "Gagal menyimpan soal.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (isNew || !id) return;
    confirmAction(
      "Hapus Soal?",
      "Soal ini akan dihapus permanen dari bank soal.",
      "Hapus",
      async () => {
        setSaving(true);
        try {
          await deleteQuestion(id);
          successHaptic();
          router.back();
        } catch (e: any) {
          setFormError(e?.message ?? "Gagal menghapus soal.");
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
        title={isNew ? "Tambah Soal" : "Edit Soal"}
        subtitle={isNew ? "Soal pilihan ganda A–D" : `ID: ${id}`}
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
            <Text style={[s.inputLabel, { marginTop: 0 }]}>Pilih Lesson *</Text>
            {lessons.length === 0 ? (
              <Text style={s.errorText}>Belum ada lesson. Buat lesson terlebih dahulu.</Text>
            ) : (
              <View style={s.chipRow}>
                {lessons.map((l) => (
                  <Pressable
                    key={l.id}
                    onPress={() => {
                      tapHaptic();
                      setLessonId(l.id);
                    }}
                    style={[s.chip, lessonId === l.id && s.chipActive]}
                  >
                    <Text style={[s.chipText, lessonId === l.id && s.chipTextActive]} numberOfLines={1}>
                      {l.title}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}

            <Text style={s.inputLabel}>Pertanyaan *</Text>
            <TextInput
              value={prompt}
              onChangeText={setPrompt}
              placeholder="Tulis pertanyaan soal..."
              placeholderTextColor={adminColors.subtle}
              multiline
              style={[s.input, s.inputMultiline]}
            />

            <Text style={s.inputLabel}>Teks Bacaan / Konteks (Opsional)</Text>
            <TextInput
              value={passage}
              onChangeText={setPassage}
              placeholder="Tempel kutipan bacaan atau transkrip audio singkat..."
              placeholderTextColor={adminColors.subtle}
              multiline
              style={[s.input, s.inputMultiline]}
            />

            <Text style={s.inputLabel}>Opsi Jawaban & Kunci *</Text>
            <Text style={styles.helperText}>Ketuk huruf opsi untuk menandai kunci jawaban yang benar.</Text>
            <View style={styles.optionsList}>
              {OPTION_KEYS.map((key) => {
                const isCorrect = correctOption === key;
                return (
                  <View key={key} style={styles.optionRow}>
                    <Pressable
                      onPress={() => {
                        tapHaptic();
                        setCorrectOption(key);
                      }}
                      style={[styles.optionKeyBtn, isCorrect && styles.optionKeyBtnActive]}
                    >
                      <Text style={[styles.optionKeyText, isCorrect && styles.optionKeyTextActive]}>
                        {key}
                      </Text>
                      {isCorrect ? (
                        <Ionicons name="checkmark" size={12} color={adminColors.bg} />
                      ) : null}
                    </Pressable>
                    <TextInput
                      value={options[key]}
                      onChangeText={(val) => setOptionValue(key, val)}
                      placeholder={`Isi jawaban opsi ${key}...`}
                      placeholderTextColor={adminColors.subtle}
                      style={[s.input, styles.optionInput, isCorrect && styles.optionInputActive]}
                    />
                  </View>
                );
              })}
            </View>

            <View style={styles.row}>
              <View style={{ flex: 2 }}>
                <Text style={s.inputLabel}>Tingkat Kesulitan</Text>
                <View style={s.chipRow}>
                  {DIFFICULTIES.map((d) => (
                    <Pressable
                      key={d.value}
                      onPress={() => setDifficulty(d.value)}
                      style={[
                        s.chip,
                        difficulty === d.value && {
                          backgroundColor: `${d.color}22`,
                          borderColor: d.color,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          s.chipText,
                          difficulty === d.value && { color: d.color },
                        ]}
                      >
                        {d.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
              <View style={{ flex: 1 }}>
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

            <Text style={s.inputLabel}>Pembahasan (Opsional)</Text>
            <TextInput
              value={explanation}
              onChangeText={setExplanation}
              placeholder="Jelaskan alasan mengapa kunci jawaban tersebut benar..."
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
                  {saving ? "Menyimpan..." : isNew ? "Simpan Soal" : "Simpan Perubahan"}
                </Text>
              </Pressable>

              {!isNew ? (
                <Pressable onPress={handleDelete} disabled={saving} style={s.dangerBtn}>
                  <Ionicons name="trash-outline" size={18} color={adminColors.danger} />
                  <Text style={s.dangerBtnText}>Hapus Soal</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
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
  helperText: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: adminColors.muted,
    marginBottom: 10,
    marginTop: -2,
  },
  optionsList: {
    gap: 10,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  optionKeyBtn: {
    width: 44,
    height: 46,
    borderRadius: 12,
    backgroundColor: adminColors.bgElevated,
    borderWidth: 1,
    borderColor: adminColors.border,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 2,
  },
  optionKeyBtnActive: {
    backgroundColor: adminColors.success,
    borderColor: adminColors.success,
  },
  optionKeyText: {
    fontFamily: "Poppins_700Bold",
    fontSize: 14,
    color: adminColors.muted,
  },
  optionKeyTextActive: {
    color: adminColors.bg,
  },
  optionInput: {
    flex: 1,
  },
  optionInputActive: {
    borderColor: adminColors.success,
    backgroundColor: "rgba(59, 214, 113, 0.08)",
  },
  row: {
    flexDirection: "row",
    gap: 12,
    alignItems: "flex-start",
  },
  buttonStack: {
    gap: 10,
    marginTop: 22,
  },
});
