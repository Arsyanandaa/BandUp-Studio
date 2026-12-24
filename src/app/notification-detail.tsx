import { router, useLocalSearchParams } from "expo-router";
import { Text, TouchableOpacity, View } from "react-native";

export default function NotificationDetail() {
  const { title, body } = useLocalSearchParams<{ title?: string; body?: string }>();

  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center", gap: 12, padding: 24, backgroundColor: "white" }}>
      <Text style={{ fontSize: 22, fontWeight: "700", color: "black" }}>{title || "Detail Notifikasi"}</Text>
      <Text style={{ color: "black" }}>{body}</Text>
      <TouchableOpacity onPress={() => router.back()}>
        <Text style={{ color: "#9B7EDE", fontWeight: "600" }}>Kembali</Text>
      </TouchableOpacity>
    </View>
  );
}