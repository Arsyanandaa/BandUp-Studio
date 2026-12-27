import AsyncStorage from "@react-native-async-storage/async-storage";

const UNREAD_KEY = "bandup_unread_notifications";

export async function getUnreadNotificationCount(): Promise<number> {
  const raw = await AsyncStorage.getItem(UNREAD_KEY);
  const parsed = raw ? Number.parseInt(raw, 10) : 0;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export async function incrementUnreadNotificationCount(by = 1): Promise<number> {
  const current = await getUnreadNotificationCount();
  const next = current + by;
  await AsyncStorage.setItem(UNREAD_KEY, String(next));
  return next;
}

export async function clearUnreadNotificationCount(): Promise<void> {
  await AsyncStorage.setItem(UNREAD_KEY, "0");
}
