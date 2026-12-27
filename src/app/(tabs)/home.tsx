import ActivityCard, { Activity } from "@/components/home/ActivityCard";
import HomeActionButton from "@/components/home/HomeActionButton";
import HomeHeader from "@/components/home/HomeHeader";
import ProgressCard from "@/components/home/ProgressCard";
import StreakBadge from "@/components/home/StreakBadge";
import WeeklyStreak, {
  DayStatus,
  WeekDay,
} from "@/components/home/WeeklyStreak";
import { homeAssets } from "@/constants/homeAssets";
import { useAuth } from "@/context/auth-context";
import { useUser } from "@/context/user-context";
import { getGuestProgress } from "@/lib/storage";
import { homeStyles as s } from "@/styles/home";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Image, ScrollView, StatusBar, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const DAY_LABELS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

// Mock data: nanti ganti dari state/penyimpanan lokal
const REST_DAYS = [5, 6]; // indeks hari: Mo=0 ... Su=6
const COMPLETED_OFFSETS = [1, 2, 3, 4]; // berapa hari lalu user selesai belajar

const dateKey = (d: Date) =>
  `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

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

const ACTIVITIES: Activity[] = [
  {
    id: "1",
    image: homeAssets.cards.focusReading,
    category: "Focus",
    title: "Reading",
    duration: "10 MIN",
  },
  {
    id: "2",
    image: homeAssets.cards.happinessListening,
    category: "Happiness",
    title: "Listening",
    duration: "10 MIN",
  },
  {
    id: "3",
    image: homeAssets.cards.focusReading,
    category: "Focus",
    title: "Speaking",
    duration: "10 MIN",
  },
];

export default function Home() {
  const insets = useSafeAreaInsets();
  const { name } = useUser();
  const { user } = useAuth();
  const [guest, setGuest] = useState({ xp: 0, streak: 0 });

  // Login: nama dari akun. Guest: nama dari onboarding
  const greetingName = user?.name || name;

  const today = new Date();
  const completed = new Set(
    COMPLETED_OFFSETS.map((n) => dateKey(addDays(today, -n))),
  );
  const week = buildWeek(today, completed);
  const streak = user ? user.streak : guest.streak;
  const xp = user ? user.xp : guest.xp;
  const level = Math.floor(xp / 100) + 1;
  const xpProgress = xp % 100;

  // Progres guest tersimpan di HP, baca ulang tiap Home dibuka
  useFocusEffect(
    useCallback(() => {
      getGuestProgress().then(setGuest).catch(() => {});
    }, []),
  );

  return (
    <View style={s.container}>
      <StatusBar barStyle="light-content" />
      <Image
        source={homeAssets.background}
        style={s.background}
        resizeMode="cover"
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scrollContent}
      >
        <HomeHeader name={greetingName} />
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
                params: {
                  count: String(streak),
                  days: week.map((d) => d.status).join(","),
                },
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

      {user?.role === "admin" && (
        <View style={[styles.topActions, { top: insets.top + 10 }]}>
          <HomeActionButton
            icon="create-outline"
            accessibilityLabel="Kelola Soal"
            onPress={() => router.push("/admin-questions" as any)}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  topActions: { position: "absolute", right: 16, zIndex: 10 },
});
