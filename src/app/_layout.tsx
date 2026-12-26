import "@/lib/notify";
import { Poppins_400Regular, Poppins_600SemiBold, Poppins_700Bold, useFonts } from "@expo-google-fonts/poppins";
import * as Notifications from "expo-notifications";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, router, useRootNavigationState, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useRef } from "react";
import { useColorScheme } from "react-native";
import { Platform } from "react-native";

import { AnimatedSplashOverlay } from "@/components/animated-icon";
import { AuthProvider, useAuth } from "@/context/auth-context";
import { UserProvider } from "@/context/user-context";

SplashScreen.preventAutoHideAsync();

function AuthGate() {
  const { session, loading } = useAuth();
  const segments = useSegments();
  const navState = useRootNavigationState();

  useEffect(() => {
    if (!navState?.key) return;
    if (loading) return;

    const first = (segments as string[])[0];
    const isPublicPage = first === undefined || first === "login" || first === "register";

    if (!session && !isPublicPage) {
      router.replace("/login");
    } else if (session && isPublicPage) {
      router.replace("/choose-band");
    }
  }, [session, loading, segments, navState?.key]);

  return null;
}

function NotificationRouter() {
  const { session, loading } = useAuth();
  const segments = useSegments();
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const response = Platform.OS === "web" ? null : Notifications.useLastNotificationResponse();
  const handled = useRef("");

  useEffect(() => {
    if (!response || loading || !session) return;
    const first = (segments as string[])[0];
    if (first === undefined || first === "login" || first === "register") return;

    const { identifier, content } = response.notification.request;
    const key = `${identifier}-${response.notification.date}`;
    if (Platform.OS !== "web") Notifications.clearLastNotificationResponse();
    handled.current = key;
    Notifications.clearLastNotificationResponse();

    router.push({
      pathname: (content.data?.screen || "/notification-detail") as any,
      params: { title: content.title ?? "", body: content.body ?? "" },
    });
  }, [response, loading, session, segments]);

  return null;
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const [fontsLoaded] = useFonts({
    Poppins_400Regular,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  if (!fontsLoaded) return null;

  return (
    <AuthProvider>
      <UserProvider>
        <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
          <AnimatedSplashOverlay />
          <AuthGate />
          <NotificationRouter />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="choose-band" options={{ animation: "slide_from_right" }} />
            <Stack.Screen name="daily-goal" options={{ animation: "slide_from_right" }} />
            <Stack.Screen name="choose-starter" options={{ animation: "slide_from_right" }} />
            <Stack.Screen name="rest-day" options={{ animation: "slide_from_right" }} />
            <Stack.Screen name="your-name" options={{ animation: "slide_from_right" }} />
            <Stack.Screen name="ready" options={{ animation: "slide_from_right" }} />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="streak" options={{ animation: "fade" }} />
            <Stack.Screen name="reading" options={{ animation: "slide_from_right" }} />
            <Stack.Screen name="listening" options={{ animation: "slide_from_right" }} />
            <Stack.Screen name="admin" options={{ animation: "slide_from_right" }} />
            <Stack.Screen name="camera" options={{ presentation: "fullScreenModal", animation: "slide_from_bottom" }} />
          </Stack>
        </ThemeProvider>
      </UserProvider>
    </AuthProvider>
  );
}