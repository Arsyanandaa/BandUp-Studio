import * as Haptics from "expo-haptics";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const HAPTICS_PREF_KEY = "haptics-enabled";

let enabled = true;
let loaded = false;

const isNative = Platform.OS === "ios" || Platform.OS === "android";

export function isHapticsEnabled(): boolean {
  return enabled;
}

export async function loadHapticsPreference(): Promise<boolean> {
  if (loaded) return enabled;
  loaded = true;
  if (!isNative) return enabled;

  try {
    const saved = await SecureStore.getItemAsync(HAPTICS_PREF_KEY);
    if (saved === "0" || saved === "false") {
      enabled = false;
    } else if (saved === "1" || saved === "true") {
      enabled = true;
    }
  } catch {
    // Gunakan default true bila SecureStore gagal dibaca
  }
  return enabled;
}

export async function setHapticsEnabled(value: boolean): Promise<void> {
  enabled = value;
  loaded = true;
  if (!isNative) return;

  try {
    await SecureStore.setItemAsync(HAPTICS_PREF_KEY, value ? "1" : "0");
  } catch {
    // Abaikan error penyimpanan
  }
}

export const tapHaptic = (
  style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light,
) => {
  if (!enabled || !isNative) return;
  Haptics.impactAsync(style).catch(() => {});
};

export const mediumHaptic = () => {
  tapHaptic(Haptics.ImpactFeedbackStyle.Medium);
};

export const heavyHaptic = () => {
  tapHaptic(Haptics.ImpactFeedbackStyle.Heavy);
};

export const selectionHaptic = () => {
  if (!enabled || !isNative) return;
  Haptics.selectionAsync().catch(() => {});
};

export const successHaptic = () => {
  if (!enabled || !isNative) return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
    () => {},
  );
};

export const warningHaptic = () => {
  if (!enabled || !isNative) return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
    () => {},
  );
};

export const errorHaptic = () => {
  if (!enabled || !isNative) return;
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(
    () => {},
  );
};
