import { STARTERS } from "@/constants/starters";
import { useAuth } from "@/context/auth-context";
import { useUser } from "@/context/user-context";
import { TOUR_KEY } from "@/lib/tour";
import { colors } from "@/styles/home";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Image, Modal, Pressable, StyleSheet, Text, View } from "react-native";

// Maskot pilihan user jadi pemandu, muncul sekali waktu pertama masuk Home
export default function MascotTour() {
  const { session } = useAuth();
  const { name, starter } = useUser();
  const [step, setStep] = useState<number | null>(null);
  const mascot = STARTERS.find((item) => item.id === starter) ?? STARTERS[0];

  const steps = [
    `Halo${name ? ` ${name}` : ""}! Gw bakal nemenin lu belajar.`,
    "Mulai latihan dari kartu Reading atau Listening.",
    "XP sama streak lu keliatan di sini. Latihan tiap hari biar nggak putus.",
    session ? "Atur maskot dan target lu di tab Profil." : "Daftar lewat tab Profil biar progres lu kesimpen.",
  ];

  useFocusEffect(
    useCallback(() => {
      let active = true;
      AsyncStorage.getItem(TOUR_KEY).then((done) => {
        if (active && !done) setStep(0);
      });
      return () => {
        active = false;
      };
    }, []),
  );

  if (step === null) return null;

  const finish = () => {
    setStep(null);
    void AsyncStorage.setItem(TOUR_KEY, "1");
  };
  const isLast = step === steps.length - 1;

  return (
    <Modal transparent animationType="fade" onRequestClose={finish}>
      <View style={styles.backdrop}>
        <View style={styles.bubble}>
          <Text style={styles.text}>{steps[step]}</Text>
          <View style={styles.actions}>
            <Text style={styles.counter}>
              {step + 1} / {steps.length}
            </Text>
            {!isLast && (
              <Pressable onPress={finish} hitSlop={10}>
                <Text style={styles.skip}>Lewati</Text>
              </Pressable>
            )}
            <Pressable style={styles.button} onPress={() => (isLast ? finish() : setStep(step + 1))}>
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
  backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(3,8,35,0.7)", padding: 20, paddingBottom: 40 },
  bubble: { backgroundColor: "#FFFFFF", borderRadius: 24, padding: 18 },
  text: { fontFamily: "Poppins_600SemiBold", fontSize: 16, lineHeight: 24, color: "#0E1A4F" },
  actions: { flexDirection: "row", alignItems: "center", gap: 16, marginTop: 16 },
  counter: { flex: 1, fontFamily: "Poppins_400Regular", fontSize: 12, color: "#6B73A8" },
  skip: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: "#6B73A8" },
  button: { backgroundColor: colors.primary, borderRadius: 999, paddingVertical: 10, paddingHorizontal: 22 },
  buttonText: { fontFamily: "Poppins_600SemiBold", fontSize: 14, color: "#FFFFFF" },
  mascot: { width: 130, height: 130, marginTop: 8 },
});
