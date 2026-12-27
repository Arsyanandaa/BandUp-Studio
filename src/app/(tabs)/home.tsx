import ActivityCard, { Activity } from "@/components/home/ActivityCard";
import HomeActionButton from "@/components/home/HomeActionButton";
import MascotTour from "@/components/MascotTour";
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
import { useProgress } from "@/hooks/use-progress";
import { homeStyles as s } from "@/styles/home";
import { router } from "expo-router";
import { FlatList, Image, ScrollView, StatusBar, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const DAY_LABELS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

const dateKey = (d: Date) =>
  `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

const addDays = (d: Date, n: number) => {
  const copy = new Date(d);
  copy.setDate(copy.getDate() + n);
  return copy;
};

const weekdayIndex = (d: Date) => (d.getDay() + 6) % 7;

function buildWeek(today: Date, isDone: (date: Date) => boolean): WeekDay[] {
  const monday = addDays(today, -weekdayIndex(today));
  return DAY_LABELS.map((label, i) => {
    const date = addDays(monday, i);
    let status: DayStatus = "pending";
    if (isDone(date)) status = "done";
    else if (dateKey(date) === dateKey(today)) status = "today";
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
  const { xp, level, levelProgress, streak, isDone } = useProgress();

  // Login: nama dari akun. Guest: nama dari onboarding
  const greetingName = user?.name || name;

  const week = buildWeek(new Date(), isDone);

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
          percent={levelProgress}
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

      <MascotTour />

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
