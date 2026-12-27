import { useAuth } from "@/context/auth-context";
import { getGuestProgress } from "@/lib/storage";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

const DAY_MS = 86400000;
// "2026-12-28" -> tengah malam waktu HP
const parseDate = (value: string) => new Date(`${value}T00:00:00`);
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const daysBetween = (from: Date, to: Date) => Math.round((to.getTime() - from.getTime()) / DAY_MS);

// XP, level, dan streak asli. Login: dari server. Guest: dari HP
export function useProgress() {
  const { user } = useAuth();
  const [guest, setGuest] = useState<{ xp: number; streak: number; last_active_date: string | null }>({
    xp: 0,
    streak: 0,
    last_active_date: null,
  });

  useFocusEffect(
    useCallback(() => {
      getGuestProgress().then(setGuest).catch(() => {});
    }, []),
  );

  const source = user ?? guest;
  const xp = source.xp;
  const lastActive = source.last_active_date ? parseDate(source.last_active_date) : null;
  // Streak putus kalau kemarin dan hari ini tidak latihan
  const alive = lastActive !== null && daysBetween(lastActive, startOfDay(new Date())) <= 1;
  const streak = alive ? source.streak : 0;

  // Hari yang termasuk streak: sekian hari berurutan sampai latihan terakhir
  const isDone = (date: Date) => {
    if (!lastActive || streak === 0) return false;
    const before = daysBetween(startOfDay(date), lastActive);
    return before >= 0 && before < streak;
  };

  return { xp, level: Math.floor(xp / 100) + 1, levelProgress: xp % 100, streak, isDone };
}
