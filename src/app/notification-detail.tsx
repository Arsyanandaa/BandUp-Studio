import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { tapHaptic } from "@/lib/haptics";
import { adminColors, adminStyles as s } from "@/styles/admin";

export default function NotificationDetail() {
  const { title, body } = useLocalSearchParams<{ title?: string; body?: string }>();

  return (
    <View style={s.screen}>
      <AdminHeader title="Detail Notifikasi" />
      <View style={styles.container}>
        <View style={[s.card, styles.card]}>
          <View style={styles.iconCircle}>
            <Ionicons name="notifications" size={32} color={adminColors.primary} />
          </View>
          <Text style={styles.title}>{title || "Notifikasi BandUp"}</Text>
          <Text style={styles.body}>
            {body || "Yuk lanjutkan latihan IELTS kamu hari ini supaya target band makin dekat!"}
          </Text>

          <View style={styles.actions}>
            <Pressable
              onPress={() => {
                tapHaptic();
                router.push("/reading" as any);
              }}
              style={s.primaryBtn}
            >
              <Ionicons name="book-outline" size={18} color={adminColors.text} />
              <Text style={s.primaryBtnText}>Mulai Latihan Reading</Text>
            </Pressable>

            <Pressable
              onPress={() => {
                tapHaptic();
                router.replace("/(tabs)/home" as any);
              }}
              style={s.ghostBtn}
            >
              <Ionicons name="home-outline" size={16} color={adminColors.text} />
              <Text style={s.ghostBtnText}>Kembali ke Beranda</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingBottom: 48,
  },
  card: {
    alignItems: "center",
    paddingVertical: 28,
    paddingHorizontal: 22,
    gap: 12,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: "rgba(139, 147, 255, 0.16)",
    borderWidth: 1.5,
    borderColor: adminColors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  title: {
    fontFamily: "Poppins_700Bold",
    fontSize: 20,
    color: adminColors.text,
    textAlign: "center",
  },
  body: {
    fontFamily: "Poppins_400Regular",
    fontSize: 14,
    color: adminColors.muted,
    textAlign: "center",
    lineHeight: 22,
  },
  actions: {
    width: "100%",
    gap: 10,
    marginTop: 12,
  },
});
