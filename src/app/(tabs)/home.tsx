import ActivityCard, { Activity } from "@/components/home/ActivityCard";
import HomeActionButton from "@/components/home/HomeActionButton";
import HomeHeader from "@/components/home/HomeHeader";
import ProgressCard from "@/components/home/ProgressCard";
import StreakBadge from "@/components/home/StreakBadge";
import WeeklyStreak, { DayStatus, WeekDay } from "@/components/home/WeeklyStreak";
import { homeAssets } from "@/constants/homeAssets";
import { useAuth } from "@/context/auth-context";
import { useUser } from "@/context/user-context";
import { getUnreadNotificationCount } from "@/lib/notification-badge";
import { homeStyles as s } from "@/styles/home";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, FlatList, Image, ScrollView, StatusBar, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const DAY_LABELS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

// Mock data: nanti ganti dari state/penyimpanan lokal
const REST_DAYS = [5, 6]; // indeks hari: Mo=0 ... Su=6
const COMPLETED_OFFSETS = [1, 2, 3, 4]; // berapa hari lalu user selesai belajar

const dateKey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

const addDays = (d: Date, n: number) => {
  const copy = new Date(d);
  copy.setDate(copy.getDate() + n);
  return copy;
};

const weekdayIndex = (d: Date) => (d.getDay() + 6) % 7;

function buildWeek(today: Date, completed: Set<string>): WeekDay[] {
  const monday = addDays(today, -weekdayIndex(today));
  return DAY_LABELS.map((label, i) => {
    const date = addDays(monday, i);
    let status: DayStatus = "pending";
    if (completed.has(dateKey(date))) status = "done";
    else if (dateKey(date) === dateKey(today)) status = "today";
    else if (REST_DAYS.includes(i)) status = "rest";
    return { label, status };
  });
}

function calcStreak(today: Date, completed: Set<string>) {
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const date = addDays(today, -i);
    if (completed.has(dateKey(date))) streak++;
    else if (REST_DAYS.includes(weekdayIndex(date))) continue;
    else if (i === 0) continue;
    else break;
  }
  return streak;
}

const ACTIVITIES: Activity[] = [
  { id: "1", image: homeAssets.cards.focusReading, category: "Focus", title: "Reading", duration: "10 MIN" },
  { id: "2", image: homeAssets.cards.happinessListening, category: "Happiness", title: "Listening", duration: "10 MIN" },
  { id: "3", image: homeAssets.cards.focusReading, category: "Focus", title: "Speaking", duration: "10 MIN" },
];

export default function Home() {
  const insets = useSafeAreaInsets();
  const { name } = useUser();
  const { user, logout } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const today = new Date();
  const completed = new Set(COMPLETED_OFFSETS.map((n) => dateKey(addDays(today, -n))));
  const week = buildWeek(today, completed);
  const localStreak = calcStreak(today, completed);
  const streak = user?.streak ?? localStreak;
  const xp = user?.xp ?? 0;
  const level = Math.floor(xp / 100) + 1;
  const xpProgress = xp % 100;

  useFocusEffect(
    useCallback(() => {
      let active = true;
      getUnreadNotificationCount()
        .then((count) => {
          if (active) setUnreadCount(count);
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }, []),
  );

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await logout();
    } finally {
      setSigningOut(false);
    }
  };

  const confirmLogout = () => {
    Alert.alert("Keluar?", "Kamu harus login lagi nanti.", [
      { text: "Batal", style: "cancel" },
      { text: "Keluar", style: "destructive", onPress: () => void handleSignOut() },
    ]);
  };

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" />
      <Image source={homeAssets.background} style={s.background} resizeMode="cover" />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scrollContent}>
        <HomeHeader name={user?.name || name || "Zoe"} />
        <ProgressCard
          percent={xpProgress}
          totalLabel="Total XP"
          totalValue={`${xp} XP`}
          details={[`Level ${level}`, `Streak ${streak} hari`]}
        />
        <View style={s.streakRow}>
          <WeeklyStreak days={week} streakText={`${streak} days`} />
          <StreakBadge
            count={streak}
            onPress={() =>
              router.push({
                pathname: "/streak" as any,
                params: { count: String(streak), days: week.map((d) => d.status).join(",") },
              })
            }
          />
        </View>
        <FlatList
          horizontal
          data={ACTIVITIES}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => (
            <ActivityCard
              {...item}
              index={index}
              onPress={
                item.title === "Reading"
                  ? () => router.push("/reading" as any)
                  : item.title === "Listening"
                    ? () => router.push("/listening" as any)
                    : undefined
              }
            />
          )}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.activityList}
        />
      </ScrollView>

      <View style={[styles.topActions, { top: insets.top + 10 }]}>
        <HomeActionButton
          icon="notifications-outline"
          accessibilityLabel="Notifikasi"
          badge={unreadCount}
          onPress={() => router.push("/notifications" as any)}
        />
        <HomeActionButton
          icon="alarm-outline"
          accessibilityLabel="Pengingat Harian"
          onPress={() => router.push("/daily-reminder" as any)}
        />
        <HomeActionButton
          icon="document-text-outline"
          accessibilityLabel="Buka Catatan"
          onPress={() => router.push("/notes" as any)}
        />
        {user?.role === "admin" && (
          <HomeActionButton
            icon="create-outline"
            accessibilityLabel="Kelola Soal"
            onPress={() => router.push("/admin-questions" as any)}
          />
        )}
        <HomeActionButton
          icon="log-out-outline"
          accessibilityLabel="Keluar"
          danger
          loading={signingOut}
          onPress={confirmLogout}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  topActions: {
    position: "absolute",
    right: 16,
    zIndex: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
});
