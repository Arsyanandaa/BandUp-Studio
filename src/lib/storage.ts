import AsyncStorage from "@react-native-async-storage/async-storage";

export const STORAGE_KEYS = {
  onboardingDone: "bandup_onboarding_done",
  name: "bandup_user_name",
  targetBand: "bandup_target_band",
  dailyGoal: "bandup_daily_goal",
  starter: "bandup_starter",
  restDays: "bandup_rest_days",
  guestProgress: "bandup_guest_progress",
} as const;

export async function getOnboardingDone(): Promise<boolean> {
  return (await AsyncStorage.getItem(STORAGE_KEYS.onboardingDone)) === "true";
}

export async function setOnboardingDone(done: boolean): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.onboardingDone, done ? "true" : "false");
}

export type GuestAttempt = {
  lesson_id: number;
  score: number;
  duration_seconds: number;
  created_at: string;
};

export type GuestProgress = {
  xp: number;
  streak: number;
  last_active_date: string | null;
  attempts: GuestAttempt[];
};

const DEFAULT_GUEST_PROGRESS: GuestProgress = {
  xp: 0,
  streak: 0,
  last_active_date: null,
  attempts: [],
};

export async function getGuestProgress(): Promise<GuestProgress> {
  const raw = await AsyncStorage.getItem(STORAGE_KEYS.guestProgress);
  if (!raw) return DEFAULT_GUEST_PROGRESS;

  try {
    const parsed = JSON.parse(raw) as Partial<GuestProgress>;
    return {
      xp: typeof parsed.xp === "number" ? parsed.xp : 0,
      streak: typeof parsed.streak === "number" ? parsed.streak : 0,
      last_active_date:
        typeof parsed.last_active_date === "string" ? parsed.last_active_date : null,
      attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
    };
  } catch {
    return DEFAULT_GUEST_PROGRESS;
  }
}

export async function saveGuestProgress(progress: GuestProgress): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEYS.guestProgress, JSON.stringify(progress));
}

export function todayDateString(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}

export async function recordGuestAttempt(attempt: {
  lesson_id: number;
  score: number;
  duration_seconds: number;
}): Promise<GuestProgress> {
  const prev = await getGuestProgress();
  const today = todayDateString();

  let streak = 1;
  if (prev.last_active_date === today) {
    streak = Math.max(prev.streak, 1);
  } else if (prev.last_active_date) {
    const last = new Date(`${prev.last_active_date}T00:00:00`);
    const current = new Date(`${today}T00:00:00`);
    const diffDays = Math.round((current.getTime() - last.getTime()) / 86400000);
    streak = diffDays === 1 ? prev.streak + 1 : 1;
  }

  const next: GuestProgress = {
    xp: prev.xp + 10 + attempt.score,
    streak,
    last_active_date: today,
    attempts: [
      ...prev.attempts,
      { ...attempt, created_at: new Date().toISOString() },
    ].slice(-50),
  };

  await saveGuestProgress(next);
  return next;
}
