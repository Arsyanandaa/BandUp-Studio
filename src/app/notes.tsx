import { useEffect, useState } from "react"; // BARU: tambah useEffect
import { Alert, Keyboard, ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native"; // BARU: tambah ScrollView
import { supabase } from "../lib/supabase";

export default function notesScreen() {
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [list, setList] = useState<any[]>([]); // BARU: wadah daftar

  // BARU: ambil data dari tabel
  const loadData = async () => {
    const { data, error } = await supabase
      .from("notes")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error) setList(data ?? []);
  };

  // BARU: jalan sekali pas halaman dibuka
  useEffect(() => {
    loadData();
  }, []);

  const handleSave = async () => {
    const text = content.trim();

    if (!text) {
      Alert.alert("Kosong", "Tulis isi notes nya dulu ya");
      return;
    }

    Keyboard.dismiss();
    setLoading(true);
    const { error } = await supabase.from("notes").insert({ nama: text });
    setLoading(false);

    if (error) {
      Alert.alert("Gagal", error.message);
    } else {
      Alert.alert("Berhasil", "notes nya tersimpan");
      setContent("");
      loadData(); 
    }
  };

  return (
    <View style={{ flex: 1, padding: 24, paddingTop: 64, backgroundColor: "#F3EEFF" }}>
      <Text style={{ fontSize: 28, fontWeight: "700", marginBottom: 20, color: "#3B2A63" }}>
        Catatan
      </Text>

      <TextInput
        placeholder="Nama Note..."
        placeholderTextColor="#9A8CB8"
        value={content}
        onChangeText={setContent}
        returnKeyType="done"
        onSubmitEditing={handleSave}
        style={{
          backgroundColor: "#FFFFFF",
          borderWidth: 1.5,
          borderColor: "#C9B8F0",
          borderRadius: 12,
          padding: 12,
          marginBottom: 12,
          color: "#3B2A63",
        }}
      />

      <TouchableOpacity
        onPress={handleSave}
        disabled={loading}
        style={{
          backgroundColor: loading ? "#D3C6F2" : "#9B7EDE",
          padding: 14,
          borderRadius: 12,
        }}
      >
        <Text style={{ color: "white", textAlign: "center", fontWeight: "600", fontSize: 16 }}>
          {loading ? "Menyimpan..." : "Simpan"}
        </Text>
      </TouchableOpacity>

      {/* BARU: daftar hasil inputan */}
      <ScrollView style={{ marginTop: 20 }}>
        {list.map((item) => (
          <Text key={item.id} style={{ color: "#3B2A63", paddingVertical: 8, fontSize: 16 }}>
            {item.nama}
          </Text>
        ))}
      </ScrollView>
    </View>
  );
}