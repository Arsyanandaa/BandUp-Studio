import { incrementUnreadNotificationCount } from "@/lib/notification-badge";
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const isWeb = Platform.OS === "web";

if (!isWeb) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export const DEFAULT_CHANNEL_ID = "default";
export const DAILY_ID = "daily-reminder";
const DAILY_KEY = "daily-reminder-setting";

export type ReminderSkill = "reading" | "listening" | "writing" | "speaking";

export const REMINDER_SKILLS: {
  value: ReminderSkill;
  label: string;
  body: string;
  screen: string;
}[] = [
  {
    value: "reading",
    label: "Reading",
    body: "Yuk lanjut latihan Reading IELTS hari ini!",
    screen: "/reading",
  },
  {
    value: "listening",
    label: "Listening",
    body: "Saatnya asah telinga dengan latihan Listening.",
    screen: "/listening",
  },
  {
    value: "writing",
    label: "Writing",
    body: "Luangkan 10 menit untuk latihan struktur Writing.",
    screen: "/(tabs)/home",
  },
  {
    value: "speaking",
    label: "Speaking",
    body: "Ayo latihan Speaking supaya makin lancar & pede!",
    screen: "/(tabs)/home",
  },
];

export type NotificationPermissionInfo = {
  status: "granted" | "denied" | "undetermined" | "unavailable";
  canAskAgain: boolean;
};

export type DailySetting = {
  enabled: boolean;
  hour: number;
  minute: number;
  skill?: ReminderSkill;
};

export type ScheduledReminder = {
  id: string;
  title: string;
  body: string;
  summary: string;
};

async function ensureChannels() {
  if (Platform.OS !== "android") return;
  try {
    await Notifications.setNotificationChannelAsync(DEFAULT_CHANNEL_ID, {
      name: "Notifikasi Umum",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 200, 120, 200],
      lightColor: "#8B93FF",
    });
    await Notifications.setNotificationChannelAsync(DAILY_ID, {
      name: "Pengingat Belajar Harian",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 150, 250],
      lightColor: "#8B93FF",
    });
  } catch {
    // di Expo Go atau perangkat lama bisa gagal, lanjut saja
  }
}

export async function getPermissionInfo(): Promise<NotificationPermissionInfo> {
  if (isWeb) {
    return { status: "unavailable", canAskAgain: false };
  }
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return { status: "granted", canAskAgain: true };
    if (current.status === "denied") {
      return { status: "denied", canAskAgain: current.canAskAgain };
    }
    return { status: "undetermined", canAskAgain: current.canAskAgain };
  } catch {
    return { status: "unavailable", canAskAgain: false };
  }
}

export async function requestNotificationPermission(): Promise<NotificationPermissionInfo> {
  if (isWeb) return { status: "unavailable", canAskAgain: false };
  await ensureChannels();
  try {
    const asked = await Notifications.requestPermissionsAsync();
    if (asked.granted) return { status: "granted", canAskAgain: true };
    return {
      status: asked.status === "denied" ? "denied" : "undetermined",
      canAskAgain: asked.canAskAgain,
    };
  } catch {
    return { status: "unavailable", canAskAgain: false };
  }
}

async function ensurePermission(): Promise<boolean> {
  if (isWeb) return false;
  await ensureChannels();

  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;

  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

const makeContent = (title: string, body: string, screen = "/notification-detail") => ({
  title,
  body,
  data: { screen, title, body },
});

export async function notifyNow(title = "BandUp", body = "Yuk latihan IELTS sekarang!"): Promise<boolean> {
  if (!(await ensurePermission())) return false;

  await Notifications.scheduleNotificationAsync({
    content: makeContent(title, body),
    trigger: Platform.OS === "android" ? { channelId: DEFAULT_CHANNEL_ID } : null,
  });
  await incrementUnreadNotificationCount();
  return true;
}

export async function notifyLater(seconds = 10): Promise<boolean> {
  if (!(await ensurePermission())) return false;

  await Notifications.scheduleNotificationAsync({
    content: makeContent("Pengingat belajar", "Waktunya lanjut latihan IELTS sekarang."),
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds,
      channelId: DEFAULT_CHANNEL_ID,
    },
  });
  await incrementUnreadNotificationCount();
  return true;
}

export async function notifyStreakReminder(streakDays = 4): Promise<boolean> {
  if (!(await ensurePermission())) return false;

  await Notifications.scheduleNotificationAsync({
    content: makeContent(
      `Jaga streak ${streakDays} hari kamu!`,
      "Tinggal 1 sesi singkat lagi supaya streak belajarmu tetap menyala hari ini.",
      "/(tabs)/home",
    ),
    trigger: Platform.OS === "android" ? { channelId: DEFAULT_CHANNEL_ID } : null,
  });
  return true;
}

export async function getPushToken(): Promise<string> {
  if (isWeb) {
    throw new Error("Push token hanya tersedia di aplikasi Android / iOS.");
  }
  if (!(await ensurePermission())) {
    throw new Error("Izin notifikasi ditolak.");
  }
  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) {
    throw new Error("EAS projectId belum ditemukan di app.json.");
  }
  const token = await Notifications.getExpoPushTokenAsync({ projectId });
  return token.data;
}

export async function notifyAvatarUpdated() {
  if (isWeb) return;
  try {
    if (!(await ensurePermission())) return;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Foto profil diperbarui",
        body: "Gambar sudah diganti. Tampilan profilmu sekarang lebih segar!",
        data: { screen: "/(tabs)/afsar" },
      },
      trigger: Platform.OS === "android" ? { channelId: DEFAULT_CHANNEL_ID } : null,
    });
    await incrementUnreadNotificationCount();
  } catch {
    // notifikasi hanya pelengkap
  }
}

/* ---------- Pengaturan Pengingat Harian ---------- */

export async function getDailySetting(): Promise<DailySetting> {
  const fallback: DailySetting = { enabled: false, hour: 19, minute: 0, skill: "reading" };
  if (isWeb) return fallback;

  try {
    const saved = await SecureStore.getItemAsync(DAILY_KEY);
    if (!saved) return fallback;
    const parsed = JSON.parse(saved);
    return {
      enabled: Boolean(parsed.enabled),
      hour: Number.isInteger(parsed.hour) ? parsed.hour : 19,
      minute: Number.isInteger(parsed.minute) ? parsed.minute : 0,
      skill: REMINDER_SKILLS.some((s) => s.value === parsed.skill) ? parsed.skill : "reading",
    };
  } catch {
    return fallback;
  }
}

export async function enableDailyReminder(
  hour: number,
  minute: number,
  skill: ReminderSkill = "reading",
): Promise<boolean> {
  if (!(await ensurePermission())) return false;

  const skillMeta = REMINDER_SKILLS.find((s) => s.value === skill) ?? REMINDER_SKILLS[0];

  await Notifications.cancelScheduledNotificationAsync(DAILY_ID).catch(() => {});

  await Notifications.scheduleNotificationAsync({
    identifier: DAILY_ID,
    content: makeContent("Waktunya latihan IELTS", skillMeta.body, skillMeta.screen),
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
      channelId: DAILY_ID,
    },
  });

  if (!isWeb) {
    await SecureStore.setItemAsync(
      DAILY_KEY,
      JSON.stringify({ enabled: true, hour, minute, skill }),
    );
  }

  return true;
}

export async function disableDailyReminder(
  hour: number,
  minute: number,
  skill: ReminderSkill = "reading",
): Promise<void> {
  if (!isWeb) {
    await Notifications.cancelScheduledNotificationAsync(DAILY_ID).catch(() => {});
    await SecureStore.setItemAsync(
      DAILY_KEY,
      JSON.stringify({ enabled: false, hour, minute, skill }),
    );
  }
}

/* ---------- Manajemen Jadwal Notifikasi ---------- */

function summarizeTrigger(trigger: any): string {
  if (!trigger) return "Langsung";
  if (trigger.type === "daily" || (typeof trigger.hour === "number" && typeof trigger.minute === "number")) {
    const hh = String(trigger.hour ?? 0).padStart(2, "0");
    const mm = String(trigger.minute ?? 0).padStart(2, "0");
    return `Harian · ${hh}:${mm}`;
  }
  if (trigger.type === "timeInterval" || typeof trigger.seconds === "number") {
    return `Interval · ${trigger.seconds ?? 0} dtk`;
  }
  if (trigger.date) {
    return `Tanggal · ${new Date(trigger.date).toLocaleString("id-ID")}`;
  }
  return "Terjadwal";
}

export async function getScheduledReminders(): Promise<ScheduledReminder[]> {
  if (isWeb) return [];
  try {
    const items = await Notifications.getAllScheduledNotificationsAsync();
    return items.map((item) => ({
      id: item.identifier,
      title: item.content.title ?? "Notifikasi BandUp",
      body: item.content.body ?? "",
      summary: summarizeTrigger(item.trigger),
    }));
  } catch {
    return [];
  }
}

export async function cancelScheduledReminder(id: string): Promise<void> {
  if (isWeb) return;
  await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
  if (id === DAILY_ID) {
    const current = await getDailySetting();
    await SecureStore.setItemAsync(
      DAILY_KEY,
      JSON.stringify({ ...current, enabled: false }),
    ).catch(() => {});
  }
}

export async function cancelAllScheduledReminders(): Promise<void> {
  if (isWeb) return;
  await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
  const current = await getDailySetting();
  await SecureStore.setItemAsync(
    DAILY_KEY,
    JSON.stringify({ ...current, enabled: false }),
  ).catch(() => {});
}

/* ---------- Notifikasi pertemanan & chat ---------- */

// Dipanggil sekali setelah login, biar izin ditanya sebelum ada yang masuk
export async function prepareSocialNotifications(): Promise<void> {
  try {
    await ensurePermission();
  } catch {
    // notifikasi hanya pelengkap
  }
}

export async function notifySocial(
  title: string,
  body: string,
  screen: string,
  params: Record<string, string> = {},
): Promise<void> {
  try {
    if (!(await ensurePermission())) return;

    await Notifications.scheduleNotificationAsync({
      content: { title, body, data: { screen, params } },
      trigger: Platform.OS === "android" ? { channelId: DEFAULT_CHANNEL_ID } : null,
    });
    await incrementUnreadNotificationCount();
  } catch {
    // notifikasi hanya pelengkap
  }
}
