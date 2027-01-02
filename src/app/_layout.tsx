import "@/lib/notify";
import { Poppins_400Regular, Poppins_600SemiBold, Poppins_700Bold, useFonts } from "@expo-google-fonts/poppins";
import * as Notifications from "expo-notifications";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, router, useRootNavigationState, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useRef } from "react";
import { Platform, useColorScheme } from "react-native";

import { AnimatedSplashOverlay } from "@/components/animated-icon";
import FriendNotifier from "@/components/friends/FriendNotifier";
import { AuthProvider, useAuth } from "@/context/auth-context";
import { UserProvider, useUser } from "@/context/user-context";
import { resetTo } from "@/lib/navigation";
import { loadHapticsPreference } from "@/lib/haptics";

SplashScreen.preventAutoHideAsync();

// Guest boleh pakai app. Yang dijaga cuma: kalau sudah login, jangan diam di halaman login/register.
function AuthGate() {
  const { session, loading } = useAuth();
  const { ready, onboardingDone, completeOnboarding, clearAccountData } = useUser();
  const wasLoggedIn = useRef(false);
  const segments = useSegments();
  const navState = useRootNavigationState();

  useEffect(() => {
    if (!navState?.key || loading || !ready) return;

    if (!session) {
      // Baru saja logout: bersihkan data di HP, balik ke Home sebagai guest
      if (wasLoggedIn.current) {
        wasLoggedIn.current = false;
        clearAccountData();
        resetTo("/(tabs)/home");
      }
      return;
    }
    wasLoggedIn.current = true;

    // Akun yang login dianggap sudah onboarding, jadi setelah logout balik ke Home (guest)
    if (!onboardingDone) completeOnboarding();

    const first = (segments as string[])[0];
    if (first === "login" || first === "register") resetTo("/(tabs)/home");
  }, [session, loading, ready, onboardingDone, completeOnboarding, clearAccountData, segments, navState?.key]);

  return null;
}

function NativeNotificationRouter() {
  const { session, loading } = useAuth();
  const { ready, onboardingDone } = useUser();
  const segments = useSegments();
  const response = Notifications.useLastNotificationResponse();
  const handled = useRef("");

  useEffect(() => {
    if (!response || loading || !ready || (!session && !onboardingDone)) return;
    const first = (segments as string[])[0];
    if (first === undefined || first === "login" || first === "register") return;

    const { identifier, content } = response.notification.request;
    const key = `${identifier}-${response.notification.date}`;
    if (handled.current === key) return;
    handled.current = key;
    Notifications.clearLastNotificationResponse();

    router.push({
      pathname: (content.data?.screen || "/notification-detail") as any,
      params: {
        title: content.title ?? "",
        body: content.body ?? "",
        ...(content.data?.params as Record<string, string> | undefined),
      },
    });
  }, [response, loading, ready, onboardingDone, session, segments]);

  return null;
}

function NotificationRouter() {
  if (Platform.OS === "web") return null;
  return <NativeNotificationRouter />;
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [fontsLoaded] = useFonts({
    Poppins_400Regular,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  useEffect(() => {
    loadHapticsPreference();
  }, []);

  if (!fontsLoaded) return null;

  return (
    <AuthProvider>
      <UserProvider>
        <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
          <AnimatedSplashOverlay />
          <AuthGate />
          <NotificationRouter />
          <FriendNotifier />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="choose-band" options={{ animation: "slide_from_right" }} />
            <Stack.Screen name="daily-goal" options={{ animation: "slide_from_right" }} />
            <Stack.Screen name="choose-starter" options={{ animation: "slide_from_right" }} />
            <Stack.Screen name="rest-day" options={{ animation: "slide_from_right" }} />
            <Stack.Screen name="your-name" options={{ animation: "slide_from_right" }} />
            <Stack.Screen name="ready" options={{ animation: "slide_from_right" }} />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="friend-requests" options={{ animation: "slide_from_right" }} />
            <Stack.Screen name="chat" options={{ animation: "slide_from_right" }} />
            <Stack.Screen name="edit-profile" options={{ animation: "slide_from_right" }} />
            <Stack.Screen name="streak" options={{ animation: "fade" }} />
            <Stack.Screen name="reading" options={{ animation: "slide_from_right" }} />
            <Stack.Screen name="listening" options={{ animation: "slide_from_right" }} />
            <Stack.Screen name="admin" options={{ animation: "slide_from_right" }} />
            <Stack.Screen name="notifications" options={{ animation: "slide_from_right" }} />
            <Stack.Screen name="daily-reminder" options={{ animation: "slide_from_right" }} />
            <Stack.Screen name="notification-detail" options={{ animation: "slide_from_right" }} />
            <Stack.Screen name="camera" options={{ presentation: "fullScreenModal", animation: "slide_from_bottom" }} />
            <Stack.Screen name="admin-questions" options={{ animation: "slide_from_right" }} />
          </Stack>
        </ThemeProvider>
      </UserProvider>
    </AuthProvider>
  );
}
