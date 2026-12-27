import { router } from "expo-router";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
  Alert,
} from "react-native";
import { resetTo } from "../lib/navigation";
import AuthInput from "../components/AuthInput";
import { useAuth } from "@/context/auth-context";
import { useUser } from "../context/user-context";
import { syncGuest } from "@/lib/api";
import { getGuestProgress, STORAGE_KEYS } from "@/lib/storage";
import { toProfileFields } from "@/lib/profile-fields";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { authColors, authStyles as s } from "../styles/auth";

export default function RegisterScreen() {
  const { register, updateUser } = useAuth();
  const { starter, targetBand, dailyGoal } = useUser();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  const handleRegister = async () => {
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || !trimmedEmail || password.length < 6) {
      setIsError(true);
      setMessage("Isi nama, email, dan password minimal 6 karakter.");
      return;
    }

    setLoading(true);
    setMessage("");
    try {
      await register(trimmedName, trimmedEmail, password);
      await syncGuestData();
      setIsError(false);
      setMessage("Berhasil! Akun berhasil dibuat.");
    } catch (e: any) {
      setIsError(true);
      setMessage("Gagal daftar: " + (e?.message ?? "Coba lagi."));
    } finally {
      setLoading(false);
    }
  };

  // Pilihan onboarding dan progres latihan guest ikut pindah ke akun baru
  const syncGuestData = async () => {
    try {
      const guest = await getGuestProgress();
      const result = await syncGuest({ ...toProfileFields({ starter, targetBand, dailyGoal }), ...guest });
      updateUser(result.user);
      await AsyncStorage.removeItem(STORAGE_KEYS.guestProgress);
    } catch (e: any) {
      Alert.alert("Akun jadi, tapi data guest belum tersinkron", e?.message ?? "Coba lagi nanti.");
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };

  return (
    <KeyboardAvoidingView
      style={s.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={s.container}
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity style={s.backButton} onPress={handleBack}>
          <Text style={s.backText}>←</Text>
        </TouchableOpacity>

        <Text style={s.title}>Buat akun baru</Text>

        <AuthInput
          placeholder="Nama"
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
        />

        <AuthInput
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <AuthInput
          placeholder="Password (min 6 karakter)"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
        />

        {message !== "" && (
          <Text
            style={[
              s.message,
              { color: isError ? authColors.error : authColors.success },
            ]}
          >
            {message}
          </Text>
        )}

        <TouchableOpacity
          style={[s.button, loading && s.buttonDisabled]}
          onPress={handleRegister}
          disabled={loading}
          activeOpacity={0.8}
        >
          <Text style={s.buttonText}>{loading ? "LOADING..." : "DAFTAR"}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={s.switchRow} onPress={() => resetTo("/(tabs)/home")}>
          <Text style={s.switchLink}>NANTI AJA</Text>
        </TouchableOpacity>

        <View style={s.switchRow}>
          <Text style={s.switchText}>SUDAH PUNYA AKUN? </Text>
          <TouchableOpacity onPress={() => router.replace("/login")}>
            <Text style={s.switchLink}>LOGIN</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}