[1mdiff --git a/src/lib/notify.ts b/src/lib/notify.ts[m
[1mindex 234cfb2..43394fb 100644[m
[1m--- a/src/lib/notify.ts[m
[1m+++ b/src/lib/notify.ts[m
[36m@@ -1,4 +1,14 @@[m
[32m+[m[32mimport Constants from "expo-constants";[m
[32m+[m[32mimport * as Notifications from "expo-notifications";[m
[32m+[m[32mimport { Platform } from "react-native";[m
 [m
[32m+[m[32mNotifications.setNotificationHandler({[m
[32m+[m[32m  handleNotification: async () => ({[m
[32m+[m[32m    shouldShowBanner: true,[m
[32m+[m[32m    shouldShowList: true,[m
[32m+[m[32m    shouldPlaySound: true,[m
[32m+[m[32m    shouldSetBadge: false,[m
[32m+[m[32m  }),[m
 import Constants from "expo-constants";[m
 import * as Notifications from "expo-notifications";[m
 import { Platform } from "react-native";[m
[36m@@ -154,3 +164,66 @@[m [mexport async function disableDailyReminder([m
     JSON.stringify({ enabled: false, hour, minute })[m
   );[m
 }[m
[32m+[m[32m});[m
[32m+[m
[32m+[m[32masync function ensurePermission() {[m
[32m+[m[32m  if (Platform.OS === "android") {[m
[32m+[m[32m    try {[m
[32m+[m[32m      await Notifications.setNotificationChannelAsync("default", {[m
[32m+[m[32m        name: "Umum",[m
[32m+[m[32m        importance: Notifications.AndroidImportance.HIGH,[m
[32m+[m[32m      });[m
[32m+[m[32m    } catch {}[m
[32m+[m[32m  }[m
[32m+[m[32m  const current = await Notifications.getPermissionsAsync();[m
[32m+[m[32m  if (current.granted) return true;[m
[32m+[m[32m  const asked = await Notifications.requestPermissionsAsync();[m
[32m+[m[32m  return asked.granted;[m
[32m+[m[32m}[m
[32m+[m[32mconst content = (title: string, body: string) => ({[m
[32m+[m[32m  title,[m
[32m+[m[32m  body,[m
[32m+[m[32m  data: { screen: "/halaman_baru" },[m
[32m+[m[32m});[m
[32m+[m
[32m+[m[32mexport async function notifyNow() {[m
[32m+[m[32m  if (!(await ensurePermission())) return;[m
[32m+[m[32m  await Notifications.scheduleNotificationAsync({[m
[32m+[m[32m    content: content("BandUp", "Yuk latihan IELTS sekarang!"),[m
[32m+[m[32m    trigger: { channelId: "default" },[m
[32m+[m[32m  });[m
[32m+[m[32m}[m
[32m+[m
[32m+[m[32mexport async function notifyLater(seconds: number) {[m
[32m+[m[32m  if (!(await ensurePermission())) return;[m
[32m+[m[32m  await Notifications.scheduleNotificationAsync({[m
[32m+[m[32m    content: content("Pengingat belajar", "Waktunya lanjut latihan."),[m
[32m+[m[32m    trigger: {[m
[32m+[m[32m      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,[m
[32m+[m[32m      seconds,[m
[32m+[m[32m      channelId: "default",[m
[32m+[m[32m    },[m
[32m+[m[32m  });[m
[32m+[m[32m}[m
[32m+[m
[32m+[m[32mexport async function getPushToken() {[m
[32m+[m[32m  if (!(await ensurePermission())) throw new Error("Izin notifikasi ditolak");[m
[32m+[m[32m  const projectId =[m
[32m+[m[32m    Constants.expoConfig?.extra?.eas?.projectId ??[m
[32m+[m[32m    Constants.easConfig?.projectId;[m
[32m+[m[32m  const token = await Notifications.getExpoPushTokenAsync({ projectId });[m
[32m+[m[32m  return token.data;[m
[32m+[m[32m}[m
[32m+[m
[32m+[m[32mexport async function notifyAvatarUpdated() {[m
[32m+[m[32m  try {[m
[32m+[m[32m    if (!(await ensurePermission())) return;[m
[32m+[m[32m    await Notifications.scheduleNotificationAsync({[m
[32m+[m[32m      content: {[m
[32m+[m[32m        title: "Foto profil diperbarui",[m
[32m+[m[32m        body: "Gambar sudah diganti. Tampilan profilmu sekarang lebih segar!",[m
[32m+[m[32m      },[m
[32m+[m[32m      trigger: null,[m
[32m+[m[32m    });[m
[32m+[m[32m  } catch {}[m
[32m+[m[32m}[m
