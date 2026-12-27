import { useAuth } from "@/context/auth-context";
import { STORAGE_KEYS } from "@/lib/storage";
import { NOTE_KEY } from "@/lib/today-note";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, ReactNode, useContext, useEffect, useState } from "react";

const STORAGE_KEY = "bandup.onboarding";

// Data yang disimpan di HP (dipakai guest maupun user)
type OnboardingData = {
  name: string;
  targetBand: string;
  dailyGoal: string | null;
  starter: string | null;
  restDays: string[];
  onboardingDone: boolean;
};

const EMPTY_DATA: OnboardingData = {
  name: "",
  targetBand: "",
  dailyGoal: null,
  starter: null,
  restDays: [],
  onboardingDone: false,
};

export type UserContextType = OnboardingData & {
  ready: boolean; // true kalau data dari HP sudah selesai dibaca
  setName: (name: string) => void;
  userName: string;
  setUserName: (name: string) => void;
  setTargetBand: (band: string) => void;
  setDailyGoal: (goal: string | null) => void;
  setStarter: (starter: string | null) => void;
  setRestDays: (days: string[]) => void;
  completeOnboarding: () => void;
  resetUserData: () => void;
  clearAccountData: () => void; // dipakai saat logout
  // Tujuan setelah onboarding (tidak disimpan): "register" kalau datang dari tombol Daftar
  nextAfterOnboarding: "register" | null;
  setNextAfterOnboarding: (next: "register" | null) => void;
};

const UserContext = createContext<UserContextType | undefined>(undefined);

export const UserProvider = ({ children }: { children: ReactNode }) => {
  const [data, setData] = useState<OnboardingData>(EMPTY_DATA);
  const [ready, setReady] = useState(false);
  const [nextAfterOnboarding, setNextAfterOnboarding] = useState<"register" | null>(null);

  // Baca sekali waktu app dibuka
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = { ...EMPTY_DATA, ...JSON.parse(raw) };
        // Data versi lama menyimpan menit sebagai "goal-10"
        if (saved.dailyGoal) saved.dailyGoal = saved.dailyGoal.replace("goal-", "");
        setData(saved);
      })
      .catch((e) => console.warn("Gagal baca data onboarding", e))
      .finally(() => setReady(true));
  }, []);

  // Simpan tiap ada perubahan (setelah data lama selesai dibaca, biar tidak ketimpa)
  useEffect(() => {
    if (!ready) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)).catch((e) =>
      console.warn("Gagal simpan data onboarding", e),
    );
  }, [data, ready]);

  // Login: data dari akun menimpa data di HP (yang kosong di server dibiarkan)
  const { user } = useAuth();
  useEffect(() => {
    if (!ready || !user) return;
    setData((prev) => ({
      ...prev,
      name: user.name || prev.name,
      starter: user.mascot || prev.starter,
      targetBand: user.target_band != null ? Number(user.target_band).toFixed(1) : prev.targetBand,
      dailyGoal: user.daily_minutes != null ? String(user.daily_minutes) : prev.dailyGoal,
    }));
  }, [user, ready]);

  const update = (patch: Partial<OnboardingData>) => setData((prev) => ({ ...prev, ...patch }));
  const setName = (name: string) => update({ name });

  return (
    <UserContext.Provider
      value={{
        ...data,
        ready,
        setName,
        userName: data.name,
        setUserName: setName,
        setTargetBand: (targetBand) => update({ targetBand }),
        setDailyGoal: (dailyGoal) => update({ dailyGoal }),
        setStarter: (starter) => update({ starter }),
        setRestDays: (restDays) => update({ restDays }),
        completeOnboarding: () => update({ onboardingDone: true }),
        resetUserData: () => setData(EMPTY_DATA),
        // Hapus data akun, tapi onboarding tidak diulang
        clearAccountData: () => {
          setData({ ...EMPTY_DATA, onboardingDone: true });
          void AsyncStorage.multiRemove([STORAGE_KEYS.guestProgress, NOTE_KEY]);
        },
        nextAfterOnboarding,
        setNextAfterOnboarding,
      }}
    >
      {children}
    </UserContext.Provider>
  );
};

export const useUser = (): UserContextType => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return context;
};
