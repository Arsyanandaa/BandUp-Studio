import { Stack } from "expo-router";
import { adminColors } from "@/styles/admin";

export default function AdminLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: adminColors.bg },
        animation: "slide_from_right",
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="lessons/[id]" />
      <Stack.Screen name="questions/[id]" />
    </Stack>
  );
}
