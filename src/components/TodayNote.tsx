import { loadTodayNote, NOTE_MAX, saveTodayNote } from "@/lib/today-note";
import { colors } from "@/styles/home";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

// Catatan singkat ala Notes IG, hilang setelah 24 jam
export default function TodayNote() {
  const [note, setNote] = useState("");
  const [draft, setDraft] = useState("");
  const [open, setOpen] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadTodayNote().then(setNote).catch(() => {});
    }, []),
  );

  const openEditor = () => {
    // Cek ulang, siapa tahu sudah lewat 24 jam
    loadTodayNote()
      .catch(() => "")
      .then((text) => {
        setNote(text);
        setDraft(text);
        setOpen(true);
      });
  };

  const save = (text: string) => {
    // Teks yang tidak diubah tidak memperpanjang masa berlaku
    if (text !== note) void saveTodayNote(text);
    setNote(text);
    setOpen(false);
  };

  return (
    <>
      <Pressable onPress={openEditor} style={styles.bubble}>
        {!note && <Ionicons name="add-circle" size={18} color="#9AA3D9" />}
        <Text style={note ? styles.note : styles.placeholder}>{note || "Today I learned..."}</Text>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <View style={styles.sheet}>
            <Text style={styles.title}>Today I learned</Text>
            <TextInput
              style={styles.input}
              value={draft}
              onChangeText={setDraft}
              placeholder="Hari ini gw belajar..."
              placeholderTextColor="#9AA3D9"
              maxLength={NOTE_MAX}
              multiline
              autoFocus
            />
            <Text style={styles.hint}>
              {draft.length}/{NOTE_MAX} • hilang setelah 24 jam
            </Text>
            <View style={styles.actions}>
              {!!note && (
                <Pressable onPress={() => save("")} hitSlop={10}>
                  <Text style={styles.delete}>Hapus</Text>
                </Pressable>
              )}
              <View style={{ flex: 1 }} />
              <Pressable onPress={() => setOpen(false)} hitSlop={10}>
                <Text style={styles.cancel}>Batal</Text>
              </Pressable>
              <Pressable style={[styles.button, !draft.trim() && { opacity: 0.5 }]} disabled={!draft.trim()} onPress={() => save(draft.trim())}>
                <Text style={styles.buttonText}>Simpan</Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  bubble: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    maxWidth: 190,
    backgroundColor: "#0E1A4F",
    borderWidth: 1,
    borderColor: "#1F3A9E",
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginLeft: 10,
    marginBottom: 18,
  },
  placeholder: { color: "#9AA3D9", fontStyle: "italic" },
  note: { color: "#FFFFFF", flexShrink: 1 },
  backdrop: { flex: 1, justifyContent: "center", backgroundColor: "rgba(3,8,35,0.7)", padding: 24 },
  sheet: { backgroundColor: "#0E1A4F", borderRadius: 24, padding: 20 },
  title: { color: "#FFFFFF", fontSize: 18, fontWeight: "700", marginBottom: 12 },
  input: { color: "#FFFFFF", fontSize: 16, minHeight: 70, textAlignVertical: "top", backgroundColor: "#07103A", borderRadius: 14, padding: 12 },
  hint: { color: "#9AA3D9", fontSize: 12, marginTop: 8 },
  actions: { flexDirection: "row", alignItems: "center", gap: 18, marginTop: 16 },
  delete: { color: "#FF6B6B", fontWeight: "600" },
  cancel: { color: "#9AA3D9", fontWeight: "600" },
  button: { backgroundColor: colors.primary, borderRadius: 999, paddingVertical: 10, paddingHorizontal: 22 },
  buttonText: { color: "#FFFFFF", fontWeight: "700" },
});
