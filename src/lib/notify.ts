import { Platform } from "react-native";
import * as Notifications from "expo-notifications";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

async function ensurePermission() {
  if (Platform.OS === "android") {
    try {
      await Notifications.setNotificationChannelAsync("default", {
        name: "Umum",
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    } catch {
      // channel opsional, lanjut saja
    }
  }

  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;

  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

export async function notifyAvatarUpdated() {
  try {
    const ok = await ensurePermission();
    if (!ok) return;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Foto profil diperbarui",
        body: "Gambar sudah diganti. Tampilan profilmu sekarang lebih segar!",
      },
      trigger: null,
    });
  } catch {
    // notifikasi hanya pelengkap
  }
}