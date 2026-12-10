import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "@/lib/supabase";
import { uploadToBucket } from "@/lib/upload";
import { useAuth } from "@/context/auth-context";
import { tapHaptic, successHaptic } from "@/lib/haptics";

const ui = {
  card: "#0E1A4F",
  cardBorder: "#1F3A9E",
  accent: "#8B93FF",
  text: "#FFFFFF",
  muted: "#9AA3D9",
  danger: "#FF6B6B",
};

const MAX_DOC_MB = 10;

type Doc = {
  id: string;
  name: string;
  size: number | null;
  mime_type: string | null;
  file_path: string;
  created_at: string;
};

function formatSize(bytes: number | null) {
  if (!bytes) return "-";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function iconFor(mime: string | null): keyof typeof Ionicons.glyphMap {
  if (!mime) return "document-outline";
  if (mime.startsWith("image/")) return "image-outline";
  if (mime.startsWith("audio/")) return "musical-notes-outline";
  if (mime.startsWith("video/")) return "videocam-outline";
  if (mime === "application/pdf") return "document-text-outline";
  return "document-outline";
}

export function DocumentsCard() {
  const { session } = useAuth();
  const userId = session?.user.id;

  const [docs, setDocs] = useState<Doc[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    if (!userId) return;
    const { data, error } = await supabase
      .from("user_documents")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (!error) setDocs((data as Doc[]) ?? []);
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  const pickDocument = async () => {
    tapHaptic();

    // 1. Buka pemilih file bawaan perangkat (tanpa izin runtime)
    const result = await DocumentPicker.getDocumentAsync({
      type: ["application/pdf", "image/*", "audio/*", "text/plain"],
      copyToCacheDirectory: true,
    });

    // 2. Bedakan hasil dibatalkan vs sukses
    if (result.canceled) return;

    // 3. Baca metadata dari assets
    const file = result.assets[0];
    const { name, size, mimeType, uri } = file;

    if (size && size > MAX_DOC_MB * 1024 * 1024) {
      Alert.alert("File kegedean", `Maksimal ${MAX_DOC_MB} MB.`);
      return;
    }

    setUploading(true);
    try {
      const safeName = name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `${userId}/${Date.now()}-${safeName}`;

      await uploadToBucket(
        "documents",
        path,
        uri,
        mimeType ?? "application/octet-stream"
      );

      const { error } = await supabase.from("user_documents").insert({
        user_id: userId,
        name,
        size: size ?? null,
        mime_type: mimeType ?? null,
        file_path: path,
      });
      if (error) throw error;

      await load();
      successHaptic();
    } catch (e: any) {
      Alert.alert("Gagal upload dokumen", e.message ?? "Coba lagi ya.");
    } finally {
      setUploading(false);
    }
  };

  const openDoc = async (doc: Doc) => {
    // Bucket privat: butuh signed URL yang berlaku sementara
    const { data, error } = await supabase.storage
      .from("documents")
      .createSignedUrl(doc.file_path, 60);
    if (error || !data) {
      Alert.alert("Gagal membuka file", error?.message ?? "Coba lagi.");
      return;
    }
    Linking.openURL(data.signedUrl);
  };

  const confirmDelete = (doc: Doc) =>
    Alert.alert("Hapus dokumen?", doc.name, [
      { text: "Batal", style: "cancel" },
      {
        text: "Hapus",
        style: "destructive",
        onPress: async () => {
          await supabase.storage.from("documents").remove([doc.file_path]);
          await supabase.from("user_documents").delete().eq("id", doc.id);
          load();
        },
      },
    ]);

  return (
    <View style={styles.card}>
      <Pressable style={styles.addBtn} onPress={pickDocument} disabled={uploading}>
        {uploading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <>
            <Ionicons name="cloud-upload-outline" size={20} color="#fff" />
            <Text style={styles.addText}>Upload dokumen</Text>
          </>
        )}
      </Pressable>

      {loading ? (
        <ActivityIndicator color={ui.accent} style={{ marginTop: 16 }} />
      ) : docs.length === 0 ? (
        <Text style={styles.empty}>
          Belum ada dokumen. Upload PDF, gambar, atau audio materi (maks {MAX_DOC_MB} MB).
        </Text>
      ) : (
        docs.map((doc, i) => (
          <Pressable
            key={doc.id}
            onPress={() => openDoc(doc)}
            style={[styles.item, i > 0 && styles.divider]}
          >
            <View style={styles.iconBox}>
              <Ionicons name={iconFor(doc.mime_type)} size={22} color={ui.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name} numberOfLines={1}>
                {doc.name}
              </Text>
              <Text style={styles.meta} numberOfLines={1}>
                {formatSize(doc.size)} · {doc.mime_type ?? "unknown"}
              </Text>
            </View>
            <Pressable onPress={() => confirmDelete(doc)} hitSlop={10}>
              <Ionicons name="trash-outline" size={20} color={ui.danger} />
            </Pressable>
          </Pressable>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: ui.card,
    borderColor: ui.cardBorder,
    borderWidth: 1,
    borderRadius: 20,
    marginHorizontal: 20,
    padding: 16,
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#4A57E0",
    borderRadius: 14,
    paddingVertical: 12,
  },
  addText: { color: "#fff", fontWeight: "700" },
  empty: { color: ui.muted, fontSize: 13, marginTop: 14, lineHeight: 19 },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
  },
  divider: { borderTopWidth: 1, borderTopColor: ui.cardBorder },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#07103A",
    alignItems: "center",
    justifyContent: "center",
  },
  name: { color: ui.text, fontSize: 14, fontWeight: "600" },
  meta: { color: ui.muted, fontSize: 12, marginTop: 2 },
});