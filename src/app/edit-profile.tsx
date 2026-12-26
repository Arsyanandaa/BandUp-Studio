import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BAND_OPTIONS, GOAL_MINUTES } from "../constants/options";
import { STARTERS } from "../constants/starters";
import { useAuth } from "../context/auth-context";
import { useUser } from "../context/user-context";
import { useProfile } from "../hooks/use-profile";
import { supabase } from "../lib/supabase";
import { colors } from "../styles/home";

export default function EditProfileScreen() {
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const user = useUser();
  const { profile, loading } = useProfile();

  // Draft: baru disimpan setelah tombol Simpan ditekan
  const [starter, setStarter] = useState(user.starter);
  const [name, setName] = useState(user.name);
  const [band, setBand] = useState(user.targetBand);
  const [goal, setGoal] = useState(user.dailyGoal);
  const [saving, setSaving] = useState(false);

  // User login: nama dan band dari server yang dipakai
  useEffect(() => {
    if (!profile) return;
    if (profile.display_name) setName(profile.display_name);
    if (profile.target_band) setBand(profile.target_band);
  }, [profile]);

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) return;

    if (session) {
      setSaving(true);
      const { error } = await supabase
        .from("profiles")
        .update({ display_name: trimmed, target_band: band || null })
        .eq("id", session.user.id)
        .select()
        .single();
      setSaving(false);
      if (error) {
        Alert.alert("Gagal menyimpan", error.message);
        return;
      }
    }

    // Maskot dan menit harian disimpan di HP saja
    user.setName(trimmed);
    user.setStarter(starter);
    user.setTargetBand(band);
    user.setDailyGoal(goal);
    router.back();
  };

  if (session && loading) {
    return (
      <View style={[styles.screen, styles.center]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  const canSave = name.trim().length > 0 && !saving;

  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 12 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="arrow-back" size={26} color={colors.white} />
        </Pressable>
        <Text style={styles.heading}>Edit Profil</Text>

        <Text style={styles.label}>Maskot</Text>
        <View style={styles.row}>
          {STARTERS.map((item) => (
            <Pressable
              key={item.id}
              style={[styles.option, starter === item.id && styles.selected]}
              onPress={() => setStarter(item.id)}
            >
              <Image
                source={item.image}
                style={styles.mascot}
                resizeMode="contain"
              />
              <Text style={styles.optionText}>{item.title}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Nama</Text>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Masukkan nama"
          placeholderTextColor={colors.muted}
        />

        <Text style={styles.label}>Target band</Text>
        <View style={styles.row}>
          {BAND_OPTIONS.map((item) => (
            <Pressable
              key={item.id}
              style={[styles.option, band === item.id && styles.selected]}
              onPress={() => setBand(item.id)}
            >
              <Text style={styles.optionText}>{item.label}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.label}>Menit latihan per hari</Text>
        <View style={styles.row}>
          {GOAL_MINUTES.map((minutes) => (
            <Pressable
              key={minutes}
              style={[
                styles.option,
                goal === `goal-${minutes}` && styles.selected,
              ]}
              onPress={() => setGoal(`goal-${minutes}`)}
            >
              <Text style={styles.optionText}>{minutes}</Text>
            </Pressable>
          ))}
        </View>

        <Pressable
          style={[styles.button, !canSave && { opacity: 0.5 }]}
          onPress={handleSave}
          disabled={!canSave}
        >
          <Text style={styles.buttonText}>
            {saving ? "Menyimpan..." : "Simpan"}
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  center: { justifyContent: "center", alignItems: "center" },
  content: { paddingHorizontal: 24, paddingBottom: 48 },
  heading: {
    fontFamily: "Poppins_700Bold",
    fontSize: 26,
    color: colors.white,
    marginTop: 16,
  },
  label: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 14,
    color: colors.white,
    marginTop: 24,
    marginBottom: 10,
  },
  row: { flexDirection: "row", gap: 10 },
  option: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "transparent",
    backgroundColor: colors.card,
  },
  selected: { borderColor: colors.primaryLight, backgroundColor: "#3B46A8" },
  optionText: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 14,
    color: colors.white,
    textAlign: "center",
  },
  mascot: { width: 56, height: 56, marginBottom: 6 },
  input: {
    backgroundColor: colors.card,
    borderRadius: 16,
    paddingHorizontal: 18,
    paddingVertical: 14,
    fontSize: 16,
    color: colors.white,
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 30,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 32,
  },
  buttonText: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 16,
    color: colors.white,
  },
});
