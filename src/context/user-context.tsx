import { useAuth } from "@/context/auth-context";
import { STORAGE_KEYS } from "@/lib/storage";
import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";

export type UserContextType = {
  name: string;
  setName: (name: string) => void;
  userName: string;
  setUserName: (name: string) => void;
  targetBand?: string;
  setTargetBand?: (band: string) => void;
  dailyGoal?: string | null;
  setDailyGoal?: (goal: string | null) => void;
  starter?: string | null;
  setStarter?: (starter: string | null) => void;
  restDays?: string[];
  setRestDays?: (days: string[]) => void;
  resetUserData?: () => void;
};

const UserContext = createContext<UserContextType | undefined>(undefined);

export const UserProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const [name, setNameState] = useState<string>("");
  const [targetBand, setTargetBand] = useState<string>("");
  const [dailyGoal, setDailyGoal] = useState<string | null>(null);
  const [starter, setStarter] = useState<string | null>(null);
  const [restDays, setRestDays] = useState<string[]>([]);

  useEffect(() => {
    let active = true;

    (async () => {
      const [savedName, savedTarget, savedGoal, savedStarter, savedRest] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.name),
        AsyncStorage.getItem(STORAGE_KEYS.targetBand),
        AsyncStorage.getItem(STORAGE_KEYS.dailyGoal),
        AsyncStorage.getItem(STORAGE_KEYS.starter),
        AsyncStorage.getItem(STORAGE_KEYS.restDays),
      ]);
      if (!active) return;

      if (savedName) setNameState(savedName);
      if (savedTarget) setTargetBand(savedTarget);
      if (savedGoal) setDailyGoal(savedGoal);
      if (savedStarter) setStarter(savedStarter);
      if (savedRest) {
        try {
          const parsed = JSON.parse(savedRest);
          if (Array.isArray(parsed)) setRestDays(parsed as string[]);
        } catch {
          // abaikan data lokal rusak
        }
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!user) return;

    if (user.name) {
      setNameState(user.name);
      void AsyncStorage.setItem(STORAGE_KEYS.name, user.name);
    }
    if (user.target_band != null) {
      const value = String(user.target_band);
      setTargetBand(value);
      void AsyncStorage.setItem(STORAGE_KEYS.targetBand, value);
    }
    if (user.daily_minutes != null) {
      const value = String(user.daily_minutes);
      setDailyGoal(value);
      void AsyncStorage.setItem(STORAGE_KEYS.dailyGoal, value);
    }
    if (user.mascot) {
      setStarter(user.mascot);
      void AsyncStorage.setItem(STORAGE_KEYS.starter, user.mascot);
    }
  }, [user]);

  const setName = (newName: string) => {
    setNameState(newName);
    void AsyncStorage.setItem(STORAGE_KEYS.name, newName);
  };

  const setTargetBandValue = (band: string) => {
    setTargetBand(band);
    void AsyncStorage.setItem(STORAGE_KEYS.targetBand, band);
  };

  const setDailyGoalValue = (goal: string | null) => {
    setDailyGoal(goal);
    if (goal === null) void AsyncStorage.removeItem(STORAGE_KEYS.dailyGoal);
    else void AsyncStorage.setItem(STORAGE_KEYS.dailyGoal, goal);
  };

  const setStarterValue = (nextStarter: string | null) => {
    setStarter(nextStarter);
    if (nextStarter === null) void AsyncStorage.removeItem(STORAGE_KEYS.starter);
    else void AsyncStorage.setItem(STORAGE_KEYS.starter, nextStarter);
  };

  const setRestDaysValue = (days: string[]) => {
    setRestDays(days);
    void AsyncStorage.setItem(STORAGE_KEYS.restDays, JSON.stringify(days));
  };

  const resetUserData = () => {
    setNameState("");
    setTargetBand("");
    setDailyGoal(null);
    setStarter(null);
    setRestDays([]);
    void AsyncStorage.multiRemove([
      STORAGE_KEYS.name,
      STORAGE_KEYS.targetBand,
      STORAGE_KEYS.dailyGoal,
      STORAGE_KEYS.starter,
      STORAGE_KEYS.restDays,
    ]);
  };

  return (
    <UserContext.Provider
      value={{
        name,
        setName,
        userName: name,
        setUserName: setName,
        targetBand,
        setTargetBand: setTargetBandValue,
        dailyGoal,
        setDailyGoal: setDailyGoalValue,
        starter,
        setStarter: setStarterValue,
        restDays,
        setRestDays: setRestDaysValue,
        resetUserData,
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
