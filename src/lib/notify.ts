
import { incrementUnreadNotificationCount } from "@/lib/notification-badge";
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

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
  await incrementUnreadNotificationCount();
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
  await incrementUnreadNotificationCount();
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
    await incrementUnreadNotificationCount();
  } catch {
    // notifikasi hanya pelengkap
  }
}

// Pengaturan notifikasi harian
const DAILY_ID = "daily-reminder";
const DAILY_KEY = "daily-reminder-setting";

export type DailySetting = {
  enabled: boolean;
  hour: number;
  minute: number;
};

export async function getDailySetting(): Promise<DailySetting> {
  const saved = await SecureStore.getItemAsync(DAILY_KEY);

  return saved
    ? JSON.parse(saved)
    : { enabled: false, hour: 19, minute: 0 };
}

export async function enableDailyReminder(
  hour: number,
  minute: number
) {
  if (!(await ensurePermission())) return false;

  if (Platform.OS === "android") {
    try {
      await Notifications.setNotificationChannelAsync(DAILY_ID, {
        name: "Pengingat Harian",
        importance: Notifications.AndroidImportance.HIGH,
      });
    } catch {
      // di Expo Go bisa gagal
    }
  }

  await Notifications.cancelScheduledNotificationAsync(DAILY_ID);

  await Notifications.scheduleNotificationAsync({
    identifier: DAILY_ID,
    content: {
      title: "Waktunya latihan IELTS",
      body: "Yuk lanjut latihan Reading hari ini.",
      data: { screen: "/reading" },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: DAILY_ID,
    },
  });

  await SecureStore.setItemAsync(
    DAILY_KEY,
    JSON.stringify({ enabled: true, hour, minute })
  );

  return true;
}

export async function disableDailyReminder(
  hour: number,
  minute: number
) {
  await Notifications.cancelScheduledNotificationAsync(DAILY_ID);

  await SecureStore.setItemAsync(
    DAILY_KEY,
    JSON.stringify({ enabled: false, hour, minute })
  );
}
