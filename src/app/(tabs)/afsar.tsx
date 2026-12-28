import { DocumentsCard } from "@/components/documents-card";
import { StudySpotCard } from "@/components/study-spot-card";
import TodayNote from "@/components/TodayNote";
import { TOUR_KEY } from "@/lib/tour";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth } from "@/context/auth-context";
import { useUser } from "@/context/user-context";
import { useProfile } from "@/hooks/use-profile";
import { useProgress } from "@/hooks/use-progress";
import { saveAvatar } from "@/lib/avatar";
import { mediumHaptic, successHaptic, tapHaptic } from "@/lib/haptics";
import { notifyAvatarUpdated } from "@/lib/notify";
import { uploadBanner } from "@/lib/api";
import { colors } from "@/styles/home";
import { Ionicons } from "@expo/vector-icons";
<<<<<<< HEAD
import * as Haptics from "expo-haptics";
=======
import * as DocumentPicker from "expo-document-picker";
>>>>>>> feature/haptic-notifications
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { router, useFocusEffect } from "expo-router";
import { VideoView, useVideoPlayer } from "expo-video";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  Easing,
  Extrapolation,
  FadeInDown,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const ui = {
  card: "#0E1A4F",
  cardBorder: "#1F3A9E",
  accent: "#8B93FF",
  text: "#FFFFFF",
  muted: "#9AA3D9",
  online: "#3BD671",
  danger: "#FF6B6B",
  streak: "#FF8A00",
};

const BANNER_H = 200;
const STARS = Array.from({ length: 22 }, (_, i) => ({
  x: ((i * 37) % 97) + 1,
  y: ((i * 53) % 70) + 5,
  size: 2 + (i % 3),
  delay: (i * 170) % 1800,
}));

function Star({ x, y, size, delay }: (typeof STARS)[number]) {
  const o = useSharedValue(0.15);
  useEffect(() => {
    o.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 1300 }),
          withTiming(0.15, { duration: 1300 }),
        ),
        -1,
      ),
    );
  }, [delay, o]);
  const style = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          left: `${x}%`,
          top: `${y}%`,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: "#fff",
        },
        style,
      ]}
    />
  );
}

function VideoBanner({ url }: { url: string }) {
  const player = useVideoPlayer(url, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
  return (
    <VideoView
      player={player}
      style={StyleSheet.absoluteFill}
      contentFit="cover"
      nativeControls={false}
    />
  );
}

function PressableScale({
  children,
  onPress,
  style,
  to = 0.96,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  style?: object;
  to?: number;
}) {
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Pressable
      onPress={onPress}
      onPressIn={() =>
        (s.value = withSpring(to, { damping: 15, stiffness: 300 }))
      }
      onPressOut={() =>
        (s.value = withSpring(1, { damping: 12, stiffness: 220 }))
      }
    >
      <Animated.View style={[style, anim]}>{children}</Animated.View>
    </Pressable>
  );
}

function SectionTitle({ title, right }: { title: string; right?: string }) {
  return (
    <View style={styles.sectionTitleRow}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {right ? <Text style={styles.sectionRight}>{right}</Text> : null}
    </View>
  );
}

export default function Afsar() {
  const insets = useSafeAreaInsets();
  const { session, logout } = useAuth();
  const { name, targetBand } = useUser();
  const { profile, loading, error, refresh } = useProfile();
  const [uploading, setUploading] = useState(false);
  const hasBanner = !!profile?.banner_url;
  const { xp: totalXp, level, levelProgress, streak } = useProgress();
  const stats = [
    { icon: "flame", value: String(streak), label: "Hari streak", color: ui.streak },
    { icon: "star", value: String(totalXp), label: "Total XP", color: ui.accent },
  ] as const;

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  const displayName = profile?.display_name || name || "Pengguna";
  const username =
    profile?.username || session?.user.email?.split("@")[0] || "user";
  const band = profile?.target_band || targetBand;

  /* scroll & parallax */
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });

  const bannerStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(
          scrollY.value,
          [-BANNER_H, 0, BANNER_H],
          [-BANNER_H / 2, 0, BANNER_H * 0.5],
        ),
      },
      {
        scale: interpolate(
          scrollY.value,
          [-BANNER_H, 0],
          [2, 1],
          Extrapolation.CLAMP,
        ),
      },
    ],
  }));

  const stickyStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      scrollY.value,
      [110, 170],
      [0, 1],
      Extrapolation.CLAMP,
    ),
  }));

  /* moon float */
  const moonY = useSharedValue(0);
  /* avatar glow + status pulse + press */
  const glow = useSharedValue(0);
  const avatarScale = useSharedValue(1);
  /* XP bar */
  const xpWidth = useSharedValue(0);

  useEffect(() => {
    moonY.value = withRepeat(
      withSequence(
        withTiming(-8, { duration: 2600, easing: Easing.inOut(Easing.sin) }),
        withTiming(8, { duration: 2600, easing: Easing.inOut(Easing.sin) }),
      ),
      -1,
      true,
    );
    glow.value = withRepeat(
      withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
  }, [moonY, glow]);

  useEffect(() => {
    xpWidth.value = withDelay(
      700,
      withTiming(levelProgress, {
        duration: 1200,
        easing: Easing.out(Easing.cubic),
      }),
    );
  }, [levelProgress, xpWidth]);

  const moonStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: moonY.value }],
  }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: interpolate(glow.value, [0, 1], [0.15, 0.5]),
    transform: [{ scale: interpolate(glow.value, [0, 1], [1, 1.14]) }],
  }));
  const dotStyle = useAnimatedStyle(() => ({
    transform: [{ scale: interpolate(glow.value, [0, 1], [1, 1.2]) }],
  }));
  const avatarStyle = useAnimatedStyle(() => ({
    transform: [{ scale: avatarScale.value }],
  }));
  const xpStyle = useAnimatedStyle(() => ({ width: `${xpWidth.value}%` }));

  // Upload foto/banner butuh akun
  const askToLogin = () =>
    Alert.alert("Login dulu ya", "Fitur ini butuh akun.", [
      { text: "Nanti aja", style: "cancel" },
      { text: "Login / Daftar", onPress: () => router.push("/login") },
    ]);

  const pickAvatarFromGallery = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (res.canceled) return;

    setUploading(true);
    try {
      await saveAvatar(res.assets[0].uri);
      await refresh();
      notifyAvatarUpdated();
      successHaptic();
    } catch (e: any) {
      Alert.alert("Gagal upload foto", e.message ?? "Coba lagi ya.");
    } finally {
      setUploading(false);
    }
  };

  const onAvatarPress = () => {
<<<<<<< HEAD
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (!session) return askToLogin();
=======
    mediumHaptic();
>>>>>>> feature/haptic-notifications
    Alert.alert("Foto profil", "Mau ambil foto dari mana?", [
      { text: "Ambil foto (kamera)", onPress: () => router.push("/camera") },
      { text: "Pilih dari galeri", onPress: pickAvatarFromGallery },
      { text: "Batal", style: "cancel" },
    ]);
  };
  const pickBanner = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.7,
    });
    if (result.canceled) return;

    const file = result.assets[0];
    if (file.fileSize && file.fileSize > 2 * 1024 * 1024) {
      Alert.alert("File kegedean", "Maksimal 2 MB.");
      return;
    }

    setUploading(true);
    try {
      await uploadBanner(file.uri);
      await refresh();
      successHaptic();
    } catch (e: any) {
      Alert.alert("Gagal upload banner", e.message ?? "Coba lagi ya.");
    } finally {
      setUploading(false);
    }
  };

  const onBannerPress = () => {
<<<<<<< HEAD
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (!session) return askToLogin();
    Alert.alert("Ubah banner", "Pilih gambar (maks 2 MB).", [
      { text: "Pilih dari galeri", onPress: pickBanner },
      { text: "Batal", style: "cancel" },
=======
    tapHaptic();
    Alert.alert("Ubah banner", "Pilih gambar atau video (maks 20 MB).", [
      { text: "Pilih dari file", onPress: pickBanner },
      ...(hasBanner ? [{ text: "Balik ke bulan (default)", onPress: resetBanner }] : []),
      { text: "Batal", style: "cancel" as const },
>>>>>>> feature/haptic-notifications
    ]);
  };

  const confirmLogout = () =>
    Alert.alert("Keluar?", "Kamu harus login lagi nanti.", [
      { text: "Batal", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: () => void logout(),
      },
    ]);

  // Hapus penanda, tur muncul lagi begitu Home dibuka
  const replayTour = async () => {
    await AsyncStorage.removeItem(TOUR_KEY);
    router.navigate("/(tabs)/home");
  };

  const menu = [
<<<<<<< HEAD
    {
      label: "Lihat tur",
      icon: "help-circle-outline",
      onPress: () => void replayTour(),
    },
    {
      label: "Edit Profile",
      icon: "pencil",
      onPress: () => router.push("/edit-profile"),
    },
    {
      label: "Notes",
      icon: "document-text-outline",
      onPress: () => router.push("/notes"),
    },

    {
      label: "Pengingat Harian",
      icon: "notifications-outline",
      onPress: () => router.push("/daily-reminder"),
    },
    session
      ? {
          label: "Logout",
          icon: "log-out-outline" as const,
          onPress: confirmLogout,
          danger: true,
        }
      : {
          label: "Login / Daftar",
          icon: "log-in-outline" as const,
          onPress: () => router.push("/login"),
          danger: false,
        },
=======
    { label: "Panel Admin", icon: "shield-checkmark-outline", onPress: () => router.push("/admin" as any) },
    { label: "Notifikasi & Haptics", icon: "notifications-outline", onPress: () => router.push("/notifications" as any) },
    { label: "Edit Profile", icon: "pencil", onPress: () => comingSoon("Edit profile") },
    { label: "Badges", icon: "ribbon-outline", onPress: () => comingSoon("Halaman badges") },
    { label: "Notes", icon: "document-text-outline", onPress: () => router.push("/notes") },
    { label: "Logout", icon: "log-out-outline", onPress: confirmLogout, danger: true },
>>>>>>> feature/haptic-notifications
  ] as const;

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={ui.accent} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 150 }}
      >
        {/* Banner */}
        <Animated.View style={[styles.banner, bannerStyle]}>
          <LinearGradient
            colors={["#1B2A9B", "#4A57E0", "#8B93FF"]}
            start={{ x: 0.2, y: 0 }}
            end={{ x: 0.8, y: 1 }}
            style={StyleSheet.absoluteFill}
          />

          {hasBanner ? (
            profile?.banner_type === "video" ? (
              <VideoBanner
                key={profile.banner_url!}
                url={profile.banner_url!}
              />
            ) : (
              <Image
                source={{ uri: profile!.banner_url! }}
                style={StyleSheet.absoluteFill}
                contentFit="cover"
                transition={400}
              />
            )
          ) : (
            <>
              {STARS.map((s, i) => (
                <Star key={i} {...s} />
              ))}
              <Animated.View style={[styles.moon, moonStyle]}>
                <Ionicons name="moon" size={44} color="#FFF3C4" />
              </Animated.View>
            </>
          )}

          <LinearGradient
            colors={["transparent", colors.background]}
            style={styles.bannerFade}
          />

          <Pressable
            onPress={onBannerPress}
            disabled={uploading}
            style={[styles.bannerBtn, { top: insets.top + 10 }]}
          >
            {uploading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Ionicons name="image" size={16} color="#fff" />
            )}
            <Text style={styles.bannerBtnText}>
              {uploading ? "Mengunggah..." : "Ubah banner"}
            </Text>
          </Pressable>
        </Animated.View>

        {/* Avatar + bubble */}
        <View style={styles.avatarRow}>
          <View style={styles.avatarWrap}>
            <Animated.View style={[styles.glow, glowStyle]} />
            <PressableScale onPress={onAvatarPress} to={0.92}>
              <LinearGradient
                colors={["#8B93FF", "#F472B6", "#4FD1C5"]}
                style={styles.avatarGradient}
              >
                <View style={styles.avatarInner}>
                  {profile?.avatar_url ? (
                    <Image
                      source={{ uri: profile.avatar_url }}
                      style={styles.avatar}
                      contentFit="cover"
                      transition={300}
                    />
                  ) : (
                    <View style={[styles.avatar, styles.avatarEmpty]}>
                      <Ionicons name="person" size={46} color={ui.muted} />
                    </View>
                  )}
                </View>
              </LinearGradient>
              <View style={styles.cameraBadge}>
                <Ionicons name="camera" size={14} color="#fff" />
              </View>
            </PressableScale>
            <Animated.View style={[styles.statusDot, dotStyle]} />
          </View>

          <Animated.View entering={FadeInDown.delay(300).springify()}>
            <TodayNote />
          </Animated.View>
        </View>

        {/* Identitas */}
        <Animated.View
          entering={FadeInDown.delay(150).springify()}
          style={styles.section}
        >
          <Text style={styles.name}>{displayName}</Text>
          <Text style={styles.username}>@{username}</Text>
          <View style={styles.pillRow}>
            {band ? (
              <View style={styles.pill}>
                <Ionicons name="trophy" size={13} color="#FFD166" />
                <Text style={styles.pillText}>Target Band {band}</Text>
              </View>
            ) : null}
            {profile?.location_city ? (
              <View style={styles.pill}>
                <Ionicons name="location" size={13} color={ui.accent} />
                <Text style={styles.pillText}>{profile.location_city}</Text>
              </View>
            ) : null}
            <View style={styles.pill}>
              <View style={styles.miniDot} />
              <Text style={styles.pillText}>Online</Text>
            </View>
          </View>
          {profile?.bio ? <Text style={styles.bio}>{profile.bio}</Text> : null}
          {error ? (
            <Text style={styles.error}>Gagal memuat profil: {error}</Text>
          ) : null}
        </Animated.View>

        {/* Level / XP */}
        <Animated.View
          entering={FadeInDown.delay(250).springify()}
          style={[styles.card, styles.pad]}
        >
          <View style={styles.xpHeader}>
            <View style={styles.levelChip}>
              <Text style={styles.levelText}>LV {level}</Text>
            </View>
            <Text style={styles.xpText}>
              {levelProgress} / 100 XP
            </Text>
          </View>
          <View style={styles.xpTrack}>
            <Animated.View style={[styles.xpFill, xpStyle]}>
              <LinearGradient
                colors={["#8B93FF", "#F472B6"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={StyleSheet.absoluteFill}
              />
            </Animated.View>
          </View>
        </Animated.View>

        {/* Stats */}
        <View style={styles.statsRow}>
          {stats.map((s, i) => (
            <Animated.View
              key={s.label}
              entering={FadeInDown.delay(350 + i * 90).springify()}
              style={[styles.card, styles.statCard]}
            >
              <Ionicons name={s.icon} size={20} color={s.color} />
              <Text style={styles.statValue}>{s.value}</Text>
              <Text style={styles.statLabel}>{s.label}</Text>
            </Animated.View>
          ))}
        </View>

        {/* Placeholder fitur modul */}
        <SectionTitle title="Koleksi Dokumen" />
        <Animated.View entering={FadeInDown.delay(700).springify()}>
          <DocumentsCard />
        </Animated.View>

        <SectionTitle title="Study Spot" />
        <Animated.View entering={FadeInDown.delay(780).springify()}>
          <StudySpotCard
            city={profile?.location_city ?? null}
            onSaved={refresh}
          />
        </Animated.View>

        {/* Menu */}
        <Animated.View
          entering={FadeInDown.delay(860).springify()}
          style={[styles.card, { marginTop: 24, overflow: "hidden" }]}
        >
          {menu.map((item, i) => {
            const danger = "danger" in item && item.danger;
            return (
              <PressableScale key={item.label} onPress={item.onPress} to={0.98}>
                <View style={[styles.menuItem, i > 0 && styles.menuDivider]}>
                  <Ionicons
                    name={item.icon}
                    size={20}
                    color={danger ? ui.danger : ui.muted}
                  />
                  <Text
                    style={[styles.menuText, danger && { color: ui.danger }]}
                  >
                    {item.label}
                  </Text>
                  <Ionicons name="chevron-forward" size={18} color={ui.muted} />
                </View>
              </PressableScale>
            );
          })}
        </Animated.View>
      </Animated.ScrollView>

      {/* Header sticky */}
      <Animated.View
        pointerEvents="none"
        style={[styles.sticky, { paddingTop: insets.top + 10 }, stickyStyle]}
      >
        <Text style={styles.stickyText}>{displayName}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  banner: { height: BANNER_H, overflow: "hidden" },
  bannerFade: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 70,
  },
  moon: { position: "absolute", right: 28, top: 70 },
  sticky: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    paddingBottom: 12,
    alignItems: "center",
    backgroundColor: colors.background,
    borderBottomWidth: 1,
    borderBottomColor: ui.cardBorder,
  },
  stickyText: { color: ui.text, fontSize: 16, fontWeight: "700" },

  avatarRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    paddingHorizontal: 20,
    marginTop: -64,
  },
  avatarWrap: {
    width: 120,
    height: 120,
    alignItems: "center",
    justifyContent: "center",
  },
  glow: {
    position: "absolute",
    width: 136,
    height: 136,
    borderRadius: 68,
    backgroundColor: ui.accent,
  },
  avatarGradient: { width: 120, height: 120, borderRadius: 60, padding: 3 },
  avatarInner: {
    width: 114,
    height: 114,
    borderRadius: 57,
    backgroundColor: colors.background,
    padding: 4,
  },

  avatar: { width: 106, height: 106, borderRadius: 53 },
  avatarEmpty: {
    backgroundColor: ui.card,
    alignItems: "center",
    justifyContent: "center",
  },
  cameraBadge: {
    position: "absolute",
    left: 2,
    bottom: 4,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#4A57E0",
    borderWidth: 3,
    borderColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
  },
  statusDot: {
    position: "absolute",
    right: 4,
    bottom: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: ui.online,
    borderWidth: 4,
    borderColor: colors.background,
  },
  section: { paddingHorizontal: 20, marginTop: 14 },
  name: { color: ui.text, fontSize: 28, fontWeight: "800" },
  username: { color: ui.muted, fontSize: 15, marginTop: 2 },
  pillRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: ui.card,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  pillText: { color: ui.text, fontSize: 13 },
  miniDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: ui.online },
  bio: { color: ui.muted, marginTop: 12, lineHeight: 20 },
  error: { color: ui.danger, marginTop: 10, fontSize: 12 },

  card: {
    backgroundColor: ui.card,
    borderColor: ui.cardBorder,
    borderWidth: 1,
    borderRadius: 20,
    marginHorizontal: 20,
  },
  pad: { padding: 16, marginTop: 20 },
  xpHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  levelChip: {
    backgroundColor: "#4A57E0",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  levelText: { color: "#fff", fontWeight: "800", fontSize: 12 },
  xpText: { color: ui.muted, fontSize: 13 },
  xpTrack: {
    height: 10,
    borderRadius: 5,
    backgroundColor: "#07103A",
    marginTop: 12,
    overflow: "hidden",
  },
  xpFill: { height: "100%", borderRadius: 5, overflow: "hidden" },

  statsRow: {
    flexDirection: "row",
    marginTop: 14,
    marginHorizontal: 20,
    gap: 10,
  },
  statCard: {
    flex: 1,
    marginHorizontal: 0,
    padding: 14,
    alignItems: "flex-start",
  },
  statValue: { color: ui.text, fontSize: 18, fontWeight: "800", marginTop: 8 },
  statLabel: { color: ui.muted, fontSize: 11, marginTop: 2 },

  sectionTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 22,
    marginTop: 26,
    marginBottom: 12,
  },
  sectionTitle: { color: ui.text, fontSize: 17, fontWeight: "700" },
  sectionRight: { color: ui.muted, fontSize: 13 },
  soon: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderStyle: "dashed",
  },
  soonTitle: { color: ui.text, fontSize: 15, fontWeight: "600" },
  soonSub: { color: ui.muted, fontSize: 12, marginTop: 2 },

  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  menuDivider: { borderTopWidth: 1, borderTopColor: ui.cardBorder },
  menuText: { flex: 1, color: ui.text, fontSize: 16 },

  bannerBtn: {
    position: "absolute",
    right: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(7,16,58,0.65)",
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  bannerBtnText: { color: "#fff", fontSize: 12, fontWeight: "600" },
});
