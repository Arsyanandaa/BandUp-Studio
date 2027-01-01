import { STARTERS } from "@/constants/starters";
import { useAuth } from "@/context/auth-context";
import { useUser } from "@/context/user-context";
import { TOUR_KEY } from "@/lib/tour";
import { colors } from "@/styles/home";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Image, Modal, Pressable, StyleSheet, Text, View } from "react-native";

type TourStep = {
  tab: "home" | "afsar";
  title: string;
  text: string;
};

// Maskot pilihan user jadi pemandu, muncul sekali waktu pertama masuk Home
export default function MascotTour() {
  const { session } = useAuth();
  const { name, starter } = useUser();
  const [step, setStep] = useState<number | null>(null);
  const mascot = STARTERS.find((item) => item.id === starter) ?? STARTERS[0];

  const steps: TourStep[] = [
    {
      tab: "home",
      title: `Halo${name ? ` ${name}` : ""}!`,
      text: "Selamat datang di BandUp, teman belajar IELTS lu. Gw kenalin dulu fiturnya satu-satu, ya.",
    },
    {
      tab: "home",
      title: "XP dan Level",
      text: "Kartu di bagian atas nunjukin total XP dan level lu. XP didapet dari latihan, dan tiap 100 XP naik 1 level.",
    },
    {
      tab: "home",
      title: "Streak",
      text: "Streak itu jumlah hari lu latihan berturut-turut. Kalau sehari penuh kelewat, hitungannya mulai dari nol. Pencet lencana streak buat liat detailnya.",
    },
    {
      tab: "home",
      title: "Latihan Reading",
      text: "Pencet kartu Reading buat latihan baca teks bahasa Inggris dan jawab soalnya.",
    },
    {
      tab: "home",
      title: "Latihan Listening",
      text: "Geser kartunya, terus pencet Listening buat latihan dengerin audio dan jawab soal. Latihan Speaking segera hadir.",
    },
    {
      tab: "home",
      title: "Menu bawah",
      text: "Pindah halaman lewat menu di bawah: Home, Sleep, Meditate, Music, dan Profil. Sleep, Meditate, dan Music masih disiapin.",
    },
    {
      tab: "afsar",
      title: "Profil",
      text: session
        ? "Ini halaman Profil. Lu bisa ganti foto dan banner, atau ubah data diri lewat Edit Profile."
        : "Ini halaman Profil. Daftar atau login di sini biar progres lu kesimpen dan bisa ganti foto.",
    },
    {
      tab: "afsar",
      title: "Catatan",
      text: "Pake \"Today I learned\" buat nulis singkat apa yang lu pelajari hari ini (hilang setelah 24 jam). Buat catatan biasa, buka menu Notes.",
    },
    {
      tab: "afsar",
      title: "Pengingat",
      text: "Di menu Pengingat Harian, atur jam belajar biar HP ngingetin lu. Bunyi notifikasi dan getaran dicek di Notifikasi & Haptics.",
    },
    {
      tab: "afsar",
      title: "Dokumen dan Study Spot",
      text: "Di Koleksi Dokumen lu bisa upload file. Di Study Spot lu bisa nyimpen kota tempat lu belajar.",
    },
    {
      tab: "home",
      title: "Siap mulai!",
      text: "Kalau lupa, buka Profil terus pencet \"Lihat tur\". Sekarang coba latihan pertama lu.",
    },
  ];

  useFocusEffect(
    useCallback(() => {
      let active = true;
      AsyncStorage.getItem(TOUR_KEY).then((done) => {
        // Jangan reset ke awal kalau tur lagi jalan
        if (active && !done) setStep((current) => current ?? 0);
      });
      return () => {
        active = false;
      };
    }, []),
  );

  if (step === null) return null;

  const current = steps[step];
  const isLast = step === steps.length - 1;

  const goTo = (next: number) => {
    if (steps[next].tab !== current.tab) {
      router.navigate(`/(tabs)/${steps[next].tab}` as any);
    }
    setStep(next);
  };

  const finish = async () => {
    setStep(null);
    await AsyncStorage.setItem(TOUR_KEY, "1");
    router.navigate("/(tabs)/home");
  };

  return (
    <Modal transparent animationType="fade" onRequestClose={() => void finish()}>
      <View style={styles.backdrop}>
        <View style={styles.bubble}>
          <Text style={styles.title}>{current.title}</Text>
          <Text style={styles.text}>{current.text}</Text>
          <View style={styles.actions}>
            <Text style={styles.counter}>
              {step + 1} / {steps.length}
            </Text>
            {!isLast && (
              <Pressable onPress={() => void finish()} hitSlop={10}>
                <Text style={styles.skip}>Lewati</Text>
              </Pressable>
            )}
            {step > 0 && (
              <Pressable onPress={() => goTo(step - 1)} hitSlop={10}>
                <Text style={styles.skip}>Kembali</Text>
              </Pressable>
            )}
            <Pressable style={styles.button} onPress={() => (isLast ? void finish() : goTo(step + 1))}>
              <Text style={styles.buttonText}>{isLast ? "Mulai" : "Lanjut"}</Text>
            </Pressable>
          </View>
        </View>
        <Image source={mascot.image} style={styles.mascot} resizeMode="contain" />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(3,8,35,0.55)", padding: 20, paddingBottom: 40 },
  bubble: { backgroundColor: "#FFFFFF", borderRadius: 24, padding: 18 },
  title: { fontFamily: "Poppins_700Bold", fontSize: 18, color: "#0E1A4F", marginBottom: 6 },
  text: { fontFamily: "Poppins_400Regular", fontSize: 14, lineHeight: 22, color: "#0E1A4F" },
  actions: { flexDirection: "row", alignItems: "center", gap: 16, marginTop: 16 },
  counter: { flex: 1, fontFamily: "Poppins_400Regular", fontSize: 12, color: "#6B73A8" },
  skip: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: "#6B73A8" },
  button: { backgroundColor: colors.primary, borderRadius: 999, paddingVertical: 10, paddingHorizontal: 22 },
  buttonText: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: "#FFFFFF" },
  mascot: { width: 130, height: 130, marginTop: 8 },
});