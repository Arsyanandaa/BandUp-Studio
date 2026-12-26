import { DocumentsCard } from "@/components/documents-card";
import { StudySpotCard } from "@/components/study-spot-card";
import { useAuth } from "@/context/auth-context";
import { useUser } from "@/context/user-context";
import { useProfile } from "@/hooks/use-profile";
import { saveAvatar } from "@/lib/avatar";
import { successHaptic } from "@/lib/haptics";
import { notifyAvatarUpdated } from "@/lib/notify";
import { supabase } from "@/lib/supabase";
import { uploadToBucket } from "@/lib/upload";
import { colors } from "@/styles/home";
import { Ionicons } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import * as Haptics from "expo-haptics";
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
  ZoomIn,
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

const XP = { level: 3, current: 240, next: 300 };
const STATS = [
  { icon: "flame", value: "4", label: "Hari streak", color: ui.streak },
  { icon: "time", value: "6j 20m", label: "Total belajar", color: ui.accent },
  { icon: "pie-chart", value: "91%", label: "Progress", color: "#4FD1C5" },
] as const;
const BADGES = [
  { icon: "flame", label: "3 Hari", color: "#FF8A00", unlocked: true },
  { icon: "headset", label: "Listener", color: "#4FD1C5", unlocked: true },
  { icon: "book", label: "Reader", color: "#8B93FF", unlocked: true },
  { icon: "trophy", label: "7 Hari", color: "#FFD166", unlocked: false },
  { icon: "leaf", label: "Zen", color: "#6EE7B7", unlocked: false },
  { icon: "star", label: "Band 7", color: "#F472B6", unlocked: false },
] as const;

const BANNER_H = 200;
const MAX_BANNER_MB = 20;
const STARS = Array.from({ length: 22 }, (_, i) => ({
  x: ((i * 37) % 97) + 1,
  y: ((i * 53) % 70) + 5,
  size: 2 + (i % 3),
  delay: (i * 170) % 1800,
}));

const comingSoon = (what: string) =>
  Alert.alert("Segera hadir", `${what} lagi dikerjain di step berikutnya.`);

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
  const { session } = useAuth();
  const { name, targetBand } = useUser();
  const { profile, loading, error, refresh } = useProfile();
  const [uploading, setUploading] = useState(false);
  const hasBanner = !!profile?.banner_url;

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
  const xp = useSharedValue(0);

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
    xp.value = withDelay(
      700,
      withTiming((XP.current / XP.next) * 100, {
        duration: 1200,
        easing: Easing.out(Easing.cubic),
      }),
    );
  }, [moonY, glow, xp]);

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
  const xpStyle = useAnimatedStyle(() => ({ width: `${xp.value}%` }));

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
      await saveAvatar(session!.user.id, res.assets[0].uri);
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
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Alert.alert("Foto profil", "Mau ambil foto dari mana?", [
      { text: "Ambil foto (kamera)", onPress: () => router.push("/camera") },
      { text: "Pilih dari galeri", onPress: pickAvatarFromGallery },
      { text: "Batal", style: "cancel" },
    ]);
  };

  const pickBanner = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ["image/*", "video/*"],
      copyToCacheDirectory: true,
    });
    if (result.canceled) return;

    const file = result.assets[0];
    const mime = file.mimeType ?? "";
    const isVideo = mime.startsWith("video/");

    if (file.size && file.size > MAX_BANNER_MB * 1024 * 1024) {
      Alert.alert("File kegedean", `Maksimal ${MAX_BANNER_MB} MB.`);
      return;
    }

    setUploading(true);
    try {
      const ext =
        file.name.split(".").pop()?.toLowerCase() ?? (isVideo ? "mp4" : "jpg");
      const path = `${session!.user.id}/banner-${Date.now()}.${ext}`;
      const url = await uploadToBucket("avatars", path, file.uri, mime);

      const { error } = await supabase
        .from("profiles")
        .update({ banner_url: url, banner_type: isVideo ? "video" : "image" })
        .eq("id", session!.user.id);
      if (error) throw error;

      await refresh();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e: any) {
      Alert.alert("Gagal upload banner", e.message ?? "Coba lagi ya.");
    } finally {
      setUploading(false);
    }
  };

  const resetBanner = async () => {
    await supabase
      .from("profiles")
      .update({ banner_url: null, banner_type: null })
      .eq("id", session!.user.id);
    await refresh();
  };

  const onBannerPress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert("Ubah banner", "Pilih gambar atau video (maks 20 MB).", [
      { text: "Pilih dari file", onPress: pickBanner },
      ...(hasBanner
        ? [{ text: "Balik ke bulan (default)", onPress: resetBanner }]
        : []),
      { text: "Batal", style: "cancel" as const },
    ]);
  };

  const confirmLogout = () =>
    Alert.alert("Keluar?", "Kamu harus login lagi nanti.", [
      { text: "Batal", style: "cancel" },
      {
        text: "Logout",
        style: "destructive",
        onPress: () => supabase.auth.signOut(),
      },
    ]);

  const menu = [
    {
      label: "Edit Profile",
      icon: "pencil",
      onPress: () => router.push("/edit-profile"),
    },
    {
      label: "Badges",
      icon: "ribbon-outline",
      onPress: () => comingSoon("Halaman badges"),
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
            <PressableScale
              onPress={() => comingSoon("Status 'Today I learned'")}
              style={styles.bubble}
            >
              <Ionicons name="add-circle" size={18} color={ui.muted} />
              <Text style={styles.bubbleText}>Today I learned...</Text>
            </PressableScale>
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
              <Text style={styles.levelText}>LV {XP.level}</Text>
            </View>
            <Text style={styles.xpText}>
              {XP.current} / {XP.next} XP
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
          {STATS.map((s, i) => (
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

        {/* Badges */}
        <SectionTitle
          title="Badges"
          right={`${BADGES.filter((b) => b.unlocked).length}/${BADGES.length}`}
        />
        <View style={styles.badgeRow}>
          {BADGES.map((b, i) => (
            <Animated.View
              key={b.label}
              entering={ZoomIn.delay(500 + i * 70).springify()}
              style={styles.badgeItem}
            >
              <View
                style={[
                  styles.badgeCircle,
                  { borderColor: b.unlocked ? b.color : ui.cardBorder },
                  !b.unlocked && { opacity: 0.4 },
                ]}
              >
                <Ionicons
                  name={b.unlocked ? b.icon : "lock-closed"}
                  size={22}
                  color={b.unlocked ? b.color : ui.muted}
                />
              </View>
              <Text style={styles.badgeLabel}>{b.label}</Text>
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
  bubble: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: ui.card,
    borderWidth: 1,
    borderColor: ui.cardBorder,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginLeft: 10,
    marginBottom: 18,
  },
  bubbleText: { color: ui.muted, fontStyle: "italic" },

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
  badgeRow: { flexDirection: "row", flexWrap: "wrap", paddingHorizontal: 14 },
  badgeItem: { width: "33.33%", alignItems: "center", marginBottom: 14 },
  badgeCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 2,
    backgroundColor: ui.card,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeLabel: { color: ui.muted, fontSize: 12, marginTop: 6 },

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
