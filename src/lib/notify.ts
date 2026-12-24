import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function ensurePermission() {
  if (Platform.OS === "android") {
    try {
      await Notifications.setNotificationChannelAsync("default", {
        name: "Umum",
        importance: Notifications.AndroidImportance.HIGH,
      });
    } catch {
      // di Expo Go bisa gagal, lanjut saja
    }
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}
const content = (title: string, body: string) => ({
  title,
  body,
  data: { screen: "/notification-detail" },
});

export async function notifyNow() {
  if (!(await ensurePermission())) return;
  await Notifications.scheduleNotificationAsync({
    content: content("BandUp", "Yuk latihan IELTS sekarang!"),
    trigger: { channelId: "default" },
  });
}

export async function notifyLater(seconds: number) {
  if (!(await ensurePermission())) return;
  await Notifications.scheduleNotificationAsync({
    content: content("Pengingat belajar", "Waktunya lanjut latihan."),
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
      channelId: "default",
    },
  });
}

export async function getPushToken() {
  if (!(await ensurePermission())) throw new Error("Izin notifikasi ditolak");
  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  const token = await Notifications.getExpoPushTokenAsync({ projectId });
  return token.data;
}

export async function notifyAvatarUpdated() {
  try {
    if (!(await ensurePermission())) return;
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
