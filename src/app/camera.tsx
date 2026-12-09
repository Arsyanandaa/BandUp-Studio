import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import type { CameraType } from "expo-camera";
import { Image } from "expo-image";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "@/styles/home";
import { useAuth } from "@/context/auth-context";
import { saveAvatar } from "@/lib/avatar";

const ACCENT = "#8B93FF";

export default function CameraScreen() {
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  const [facing, setFacing] = useState<CameraType>("front");
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  /* 1. Izin masih dicek */
  if (!permission) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={ACCENT} />
      </View>
    );
  }

  /* 2. Izin belum diberikan */
  if (!permission.granted) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background, padding: 32 }]}>
        <Ionicons name="camera-outline" size={56} color={ACCENT} />
        <Text style={styles.title}>Izin kamera dibutuhkan</Text>
        <Text style={styles.sub}>
          BandUp butuh kamera buat ambil foto profil kamu.
        </Text>
        <Pressable
          style={styles.primaryBtn}
          onPress={() =>
            permission.canAskAgain ? requestPermission() : Linking.openSettings()
          }
        >
          <Text style={styles.primaryText}>
            {permission.canAskAgain ? "Izinkan kamera" : "Buka pengaturan"}
          </Text>
        </Pressable>
        <Pressable onPress={() => router.back()} style={{ marginTop: 16 }}>
          <Text style={styles.sub}>Batal</Text>
        </Pressable>
      </View>
    );
  }

  const takePhoto = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const photo = await cameraRef.current?.takePictureAsync({ quality: 0.7 });
    if (photo) setPhotoUri(photo.uri);
  };

  const usePhoto = async () => {
    if (!photoUri || !session) return;
    setSaving(true);
    try {
      await saveAvatar(session.user.id, photoUri);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    } catch (e: any) {
      Alert.alert("Gagal upload foto", e.message ?? "Coba lagi ya.");
      setSaving(false);
    }
  };

  /* 3. Preview hasil foto */
  if (photoUri) {
    return (
      <View style={{ flex: 1, backgroundColor: "#000" }}>
        <Image source={{ uri: photoUri }} style={{ flex: 1 }} contentFit="cover" />
        <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 24 }]}>
          <Pressable
            style={styles.ghostBtn}
            onPress={() => setPhotoUri(null)}
            disabled={saving}
          >
            <Text style={styles.primaryText}>Ulangi</Text>
          </Pressable>
          <Pressable style={styles.primaryBtn} onPress={usePhoto} disabled={saving}>
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.primaryText}>Pakai foto ini</Text>
            )}
          </Pressable>
        </View>
      </View>
    );
  }

  /* 4. Live camera */
  return (
    <View style={{ flex: 1, backgroundColor: "#000" }}>
      <CameraView ref={cameraRef} style={{ flex: 1 }} facing={facing} />

      <Pressable
        onPress={() => router.back()}
        style={[styles.roundBtn, { top: insets.top + 12, left: 16 }]}
      >
        <Ionicons name="close" size={24} color="#fff" />
      </Pressable>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 24 }]}>
        <View style={{ width: 52 }} />
        <Pressable onPress={takePhoto} style={styles.shutterOuter}>
          <View style={styles.shutterInner} />
        </Pressable>
        <Pressable
          onPress={() => setFacing((f) => (f === "front" ? "back" : "front"))}
          style={styles.flipBtn}
        >
          <Ionicons name="camera-reverse" size={26} color="#fff" />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  title: { color: "#fff", fontSize: 20, fontWeight: "700", marginTop: 16 },
  sub: { color: "#9AA3D9", textAlign: "center", marginTop: 8 },
  primaryBtn: {
    backgroundColor: "#4A57E0",
    borderRadius: 16,
    paddingHorizontal: 24,
    paddingVertical: 14,
    marginTop: 24,
    minWidth: 150,
    alignItems: "center",
  },
  ghostBtn: {
    backgroundColor: "rgba(255,255,255,0.18)",
    borderRadius: 16,
    paddingHorizontal: 24,
    paddingVertical: 14,
    marginTop: 24,
  },
  primaryText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  roundBtn: {
    position: "absolute",
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  bottomBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingTop: 20,
  },
  shutterOuter: {
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 4,
    borderColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  shutterInner: { width: 60, height: 60, borderRadius: 30, backgroundColor: "#fff" },
  flipBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
});