import AsyncStorage from "@react-native-async-storage/async-storage";

export const NOTE_KEY = "bandup.todayNote";
export const NOTE_MAX = 60;
const NOTE_LIFETIME = 24 * 60 * 60 * 1000;

// Catatan yang umurnya sudah 24 jam dianggap hilang
export async function loadTodayNote(): Promise<string> {
  const raw = await AsyncStorage.getItem(NOTE_KEY);
  if (!raw) return "";
  const { text, createdAt } = JSON.parse(raw);
  if (Date.now() - createdAt < NOTE_LIFETIME) return text;
  await AsyncStorage.removeItem(NOTE_KEY);
  return "";
}

export async function saveTodayNote(text: string) {
  if (!text) return AsyncStorage.removeItem(NOTE_KEY);
  return AsyncStorage.setItem(NOTE_KEY, JSON.stringify({ text, createdAt: Date.now() }));
}
