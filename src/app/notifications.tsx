<<<<<<< HEAD
import { clearUnreadNotificationCount } from "@/lib/notification-badge";
import { getPushToken, notifyLater, notifyNow } from "@/lib/notify";
import { useEffect, useState } from "react";
import { Share, Text, TouchableOpacity, View } from "react-native";
=======
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { confirmAction, showNotice } from "@/lib/confirm";
import {
  errorHaptic,
  heavyHaptic,
  isHapticsEnabled,
  loadHapticsPreference,
  mediumHaptic,
  selectionHaptic,
  setHapticsEnabled,
  successHaptic,
  tapHaptic,
  warningHaptic,
} from "@/lib/haptics";
import {
  type NotificationPermissionInfo,
  type ScheduledReminder,
  cancelAllScheduledReminders,
  cancelScheduledReminder,
  getPermissionInfo,
  getPushToken,
  getScheduledReminders,
  notifyLater,
  notifyNow,
  notifyStreakReminder,
  requestNotificationPermission,
} from "@/lib/notify";
import { adminColors, adminStyles as s } from "@/styles/admin";
>>>>>>> feature/haptic-notifications

const HAPTIC_TESTS = [
  { key: "light", label: "Light", icon: "radio-button-on-outline" as const, color: adminColors.info, run: () => tapHaptic() },
  { key: "medium", label: "Medium", icon: "pulse-outline" as const, color: adminColors.primary, run: mediumHaptic },
  { key: "heavy", label: "Heavy", icon: "hammer-outline" as const, color: adminColors.pink, run: heavyHaptic },
  { key: "selection", label: "Selection", icon: "options-outline" as const, color: adminColors.gold, run: selectionHaptic },
  { key: "success", label: "Success", icon: "checkmark-circle-outline" as const, color: adminColors.success, run: successHaptic },
  { key: "warning", label: "Warning", icon: "alert-circle-outline" as const, color: adminColors.warning, run: warningHaptic },
  { key: "error", label: "Error", icon: "close-circle-outline" as const, color: adminColors.danger, run: errorHaptic },
];

export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const [perm, setPerm] = useState<NotificationPermissionInfo>({
    status: Platform.OS === "web" ? "unavailable" : "undetermined",
    canAskAgain: true,
  });
  const [scheduled, setScheduled] = useState<ScheduledReminder[]>([]);
  const [token, setToken] = useState("");
  const [tokenError, setTokenError] = useState("");
  const [loadingToken, setLoadingToken] = useState(false);
  const [hapticsOn, setHapticsOn] = useState(isHapticsEnabled());
  const [lastHaptic, setLastHaptic] = useState("");

<<<<<<< HEAD
  useEffect(() => {
    void clearUnreadNotificationCount();
  }, []);

  const handleToken = async () => {
    try {
      const result = await getPushToken();
      console.log("Push token:", result);
      setToken(result);
    } catch (e) {
      setToken(`Gagal: ${(e as Error).message}`);
=======
  const refreshStatus = useCallback(async () => {
    const [permInfo, items, hapticsPref] = await Promise.all([
      getPermissionInfo(),
      getScheduledReminders(),
      loadHapticsPreference(),
    ]);
    setPerm(permInfo);
    setScheduled(items);
    setHapticsOn(hapticsPref);
  }, []);

  useFocusEffect(
    useCallback(() => {
      refreshStatus();
    }, [refreshStatus]),
  );

  const handleRequestPermission = async () => {
    tapHaptic();
    if (perm.status === "denied" && !perm.canAskAgain) {
      Linking.openSettings().catch(() => {});
      return;
    }
    const next = await requestNotificationPermission();
    setPerm(next);
    if (next.status === "granted") {
      successHaptic();
    } else {
      warningHaptic();
>>>>>>> feature/haptic-notifications
    }
  };

  const handleNotifyNow = async () => {
    tapHaptic();
    if (Platform.OS === "web") {
      showNotice("Khusus HP", "Notifikasi lokal hanya bisa diuji di perangkat Android / iOS (APK tes atau dev build).");
      return;
    }
    const ok = await notifyNow();
    if (ok) {
      successHaptic();
      showNotice("Terkirim", "Notifikasi lokal dikirim sekarang.");
    } else {
      errorHaptic();
      showNotice("Izin ditolak", "Aktifkan izin notifikasi terlebih dahulu.");
    }
    refreshStatus();
  };

  const handleNotifyLater = async () => {
    tapHaptic();
    if (Platform.OS === "web") {
      showNotice("Khusus HP", "Notifikasi terjadwal hanya bisa diuji di Android / iOS.");
      return;
    }
    const ok = await notifyLater(10);
    if (ok) {
      successHaptic();
      showNotice("Terjadwal", "Notifikasi akan muncul dalam 10 detik. Coba tutup atau minimize aplikasi.");
    } else {
      errorHaptic();
      showNotice("Izin ditolak", "Aktifkan izin notifikasi terlebih dahulu.");
    }
    refreshStatus();
  };

  const handleStreakNotify = async () => {
    tapHaptic();
    if (Platform.OS === "web") {
      showNotice("Khusus HP", "Notifikasi pengingat streak hanya bisa diuji di Android / iOS.");
      return;
    }
    const ok = await notifyStreakReminder(4);
    if (ok) {
      successHaptic();
    } else {
      errorHaptic();
      showNotice("Izin ditolak", "Aktifkan izin notifikasi terlebih dahulu.");
    }
    refreshStatus();
  };

  const handleGetToken = async () => {
    tapHaptic();
    setLoadingToken(true);
    setTokenError("");
    try {
      const result = await getPushToken();
      setToken(result);
      successHaptic();
    } catch (e) {
      setToken("");
      setTokenError((e as Error).message);
      errorHaptic();
    } finally {
      setLoadingToken(false);
    }
  };

  const handleCancelOne = (item: ScheduledReminder) => {
    warningHaptic();
    confirmAction(
      "Batalkan jadwal?",
      `Jadwal "${item.title}" (${item.summary}) akan dihapus.`,
      "Batalkan",
      async () => {
        await cancelScheduledReminder(item.id);
        successHaptic();
        refreshStatus();
      },
      true,
    );
  };

  const handleCancelAll = () => {
    warningHaptic();
    confirmAction(
      "Batalkan semua jadwal?",
      "Semua notifikasi terjadwal termasuk pengingat harian akan dihentikan.",
      "Hapus Semua",
      async () => {
        await cancelAllScheduledReminders();
        successHaptic();
        refreshStatus();
      },
      true,
    );
  };

  const handleToggleHaptics = async (val: boolean) => {
    await setHapticsEnabled(val);
    setHapticsOn(val);
    if (val) {
      successHaptic();
      setLastHaptic("Haptics diaktifkan");
    } else {
      setLastHaptic("Haptics dimatikan");
    }
  };

  const permColor =
    perm.status === "granted"
      ? adminColors.success
      : perm.status === "denied"
        ? adminColors.danger
        : adminColors.warning;

  const permLabel =
    perm.status === "granted"
      ? "Izin Aktif"
      : perm.status === "denied"
        ? "Izin Ditolak"
        : perm.status === "unavailable"
          ? "Preview Web (Nonaktif)"
          : "Belum Diizinkan";

  return (
    <View style={s.screen}>
      <AdminHeader
        title="Notifikasi & Haptics"
        subtitle="Tes fitur perangkat untuk APK"
        right={
          <Pressable onPress={refreshStatus} style={styles.iconBtn} hitSlop={8}>
            <Ionicons name="refresh" size={18} color={adminColors.text} />
          </Pressable>
        }
      />

      <ScrollView
        contentContainerStyle={[s.content, { paddingBottom: Math.max(insets.bottom, 16) + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Status izin */}
        <View style={[s.card, styles.permCard]}>
          <View style={styles.permRow}>
            <View style={[styles.permIcon, { backgroundColor: `${permColor}22`, borderColor: `${permColor}55` }]}>
              <Ionicons
                name={perm.status === "granted" ? "notifications" : "notifications-off-outline"}
                size={22}
                color={permColor}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{permLabel}</Text>
              <Text style={styles.cardSub}>
                {perm.status === "granted"
                  ? "Siap menerima pengingat lokal & terjadwal."
                  : perm.status === "unavailable"
                    ? "Jalankan di APK Android untuk menguji getar & notifikasi asli."
                    : "Berikan izin supaya pengingat belajar bisa tampil."}
              </Text>
            </View>
          </View>
          {perm.status !== "granted" && perm.status !== "unavailable" ? (
            <Pressable onPress={handleRequestPermission} style={[s.primaryBtn, { marginTop: 12 }]}>
              <Ionicons name="shield-checkmark-outline" size={18} color={adminColors.text} />
              <Text style={s.primaryBtnText}>
                {perm.status === "denied" && !perm.canAskAgain ? "Buka Pengaturan HP" : "Izinkan Notifikasi"}
              </Text>
            </Pressable>
          ) : null}
        </View>

        {/* Pengujian Notifikasi */}
        <Text style={s.sectionLabel}>Uji Notifikasi Lokal</Text>
        <View style={[s.card, styles.stack]}>
          <Pressable onPress={handleNotifyNow} style={s.primaryBtn}>
            <Ionicons name="flash-outline" size={18} color={adminColors.text} />
            <Text style={s.primaryBtnText}>Kirim Notif Sekarang</Text>
          </Pressable>

          <View style={styles.btnRow}>
            <Pressable onPress={handleNotifyLater} style={[s.ghostBtn, styles.half]}>
              <Ionicons name="timer-outline" size={16} color={adminColors.info} />
              <Text style={[s.ghostBtnText, { color: adminColors.info }]}>10 Detik Lagi</Text>
            </Pressable>
            <Pressable onPress={handleStreakNotify} style={[s.ghostBtn, styles.half]}>
              <Ionicons name="flame-outline" size={16} color={adminColors.warning} />
              <Text style={[s.ghostBtnText, { color: adminColors.warning }]}>Notif Streak</Text>
            </Pressable>
          </View>

          <Pressable
            onPress={() => {
              tapHaptic();
              router.push("/daily-reminder" as any);
            }}
            style={styles.navRow}
          >
            <View style={styles.navIcon}>
              <Ionicons name="alarm-outline" size={18} color={adminColors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.navTitle}>Pengingat Belajar Harian</Text>
              <Text style={styles.navSub}>Atur jam, menit, dan skill fokus harian</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={adminColors.muted} />
          </Pressable>
        </View>

        {/* Jadwal aktif */}
        <View style={styles.sectionHeader}>
          <Text style={[s.sectionLabel, { marginTop: 18, marginBottom: 8 }]}>
            Jadwal Aktif ({scheduled.length})
          </Text>
          {scheduled.length > 0 ? (
            <Pressable onPress={handleCancelAll} hitSlop={8}>
              <Text style={styles.clearAllText}>Batalkan semua</Text>
            </Pressable>
          ) : null}
        </View>
        <View style={s.card}>
          {scheduled.length === 0 ? (
            <Text style={styles.emptyText}>
              Belum ada notifikasi terjadwal. Coba tekan &quot;10 Detik Lagi&quot; atau aktifkan Pengingat Harian.
            </Text>
          ) : (
            scheduled.map((item, idx) => (
              <View key={item.id} style={[styles.schedRow, idx > 0 && styles.divider]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.schedTitle}>{item.title}</Text>
                  <Text style={styles.schedSub} numberOfLines={1}>
                    {item.summary} · {item.body}
                  </Text>
                </View>
                <Pressable onPress={() => handleCancelOne(item)} hitSlop={8} style={styles.trashBtn}>
                  <Ionicons name="trash-outline" size={16} color={adminColors.danger} />
                </Pressable>
              </View>
            ))
          )}
        </View>

        {/* Push token */}
        <Text style={s.sectionLabel}>Expo Push Token</Text>
        <View style={[s.card, styles.stack]}>
          <Pressable onPress={handleGetToken} disabled={loadingToken} style={s.ghostBtn}>
            {loadingToken ? (
              <ActivityIndicator size="small" color={adminColors.primary} />
            ) : (
              <Ionicons name="key-outline" size={16} color={adminColors.primary} />
            )}
            <Text style={[s.ghostBtnText, { color: adminColors.primary }]}>
              {loadingToken ? "Mengambil token..." : "Ambil Push Token"}
            </Text>
          </Pressable>

          {tokenError ? <Text style={s.errorText}>{tokenError}</Text> : null}

          {token ? (
            <View style={styles.tokenBox}>
              <Text selectable style={styles.tokenText}>
                {token}
              </Text>
              <Pressable
                onPress={() => {
                  tapHaptic();
                  Share.share({ message: token });
                }}
                style={[s.primaryBtn, { marginTop: 10, paddingVertical: 10 }]}
              >
                <Ionicons name="share-outline" size={16} color={adminColors.text} />
                <Text style={s.primaryBtnText}>Bagikan Token</Text>
              </Pressable>
            </View>
          ) : null}
        </View>

        {/* Tes Haptics */}
        <Text style={s.sectionLabel}>Tes Haptics (APK Test)</Text>
        <View style={s.card}>
          <View style={styles.hapticHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Umpan Balik Getar</Text>
              <Text style={styles.cardSub}>
                {Platform.OS === "web"
                  ? "Getar hanya aktif di HP Android / iOS"
                  : hapticsOn
                    ? lastHaptic || "Ketuk tombol di bawah untuk menguji tiap pola"
                    : "Dimatikan di perangkat ini"}
              </Text>
            </View>
            <Switch
              value={hapticsOn}
              onValueChange={handleToggleHaptics}
              trackColor={{ false: adminColors.borderSoft, true: adminColors.action }}
              thumbColor={hapticsOn ? adminColors.primary : adminColors.muted}
            />
          </View>

          <View style={styles.hapticGrid}>
            {HAPTIC_TESTS.map((item) => (
              <Pressable
                key={item.key}
                disabled={!hapticsOn}
                onPress={() => {
                  item.run();
                  setLastHaptic(`Teruji: ${item.label}`);
                }}
                style={({ pressed }) => [
                  styles.hapticBtn,
                  !hapticsOn && styles.hapticBtnDisabled,
                  pressed && styles.hapticBtnPressed,
                ]}
              >
                <Ionicons name={item.icon} size={18} color={hapticsOn ? item.color : adminColors.subtle} />
                <Text style={[styles.hapticBtnText, !hapticsOn && { color: adminColors.subtle }]}>
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: adminColors.card,
    borderWidth: 1,
    borderColor: adminColors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  permCard: {
    marginTop: 4,
  },
  permRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  permIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: {
    fontFamily: "Poppins_700Bold",
    fontSize: 15,
    color: adminColors.text,
  },
  cardSub: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: adminColors.muted,
    marginTop: 1,
    lineHeight: 17,
  },
  stack: {
    gap: 10,
  },
  btnRow: {
    flexDirection: "row",
    gap: 10,
  },
  half: {
    flex: 1,
  },
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: adminColors.bgElevated,
    borderWidth: 1,
    borderColor: adminColors.borderSoft,
    borderRadius: 14,
    padding: 12,
    marginTop: 2,
  },
  navIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(139, 147, 255, 0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  navTitle: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 13.5,
    color: adminColors.text,
  },
  navSub: {
    fontFamily: "Poppins_400Regular",
    fontSize: 11.5,
    color: adminColors.muted,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  clearAllText: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 12,
    color: adminColors.danger,
    marginTop: 10,
  },
  emptyText: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12.5,
    color: adminColors.muted,
    lineHeight: 19,
  },
  schedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
  },
  divider: {
    borderTopWidth: 1,
    borderTopColor: adminColors.borderSoft,
  },
  schedTitle: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 13.5,
    color: adminColors.text,
  },
  schedSub: {
    fontFamily: "Poppins_400Regular",
    fontSize: 11.5,
    color: adminColors.muted,
  },
  trashBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "rgba(255, 107, 107, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(255, 107, 107, 0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  tokenBox: {
    backgroundColor: adminColors.bgElevated,
    borderWidth: 1,
    borderColor: adminColors.borderSoft,
    borderRadius: 12,
    padding: 12,
  },
  tokenText: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: adminColors.info,
    lineHeight: 18,
  },
  hapticHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 14,
  },
  hapticGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  hapticBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: adminColors.bgElevated,
    borderWidth: 1,
    borderColor: adminColors.border,
  },
  hapticBtnDisabled: {
    opacity: 0.45,
  },
  hapticBtnPressed: {
    backgroundColor: adminColors.cardPressed,
    transform: [{ scale: 0.96 }],
  },
  hapticBtnText: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 12.5,
    color: adminColors.text,
  },
});
