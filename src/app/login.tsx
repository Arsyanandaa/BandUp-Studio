import { router } from "expo-router";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useUser } from "../context/user-context";
import AuthInput from "../components/AuthInput";
import { useAuth } from "@/context/auth-context";
import { authColors, authStyles as s } from "../styles/auth";

export default function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  const handleLogin = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setIsError(true);
      setMessage("Email dan password wajib diisi.");
      return;
    }

    setLoading(true);
    setMessage("");
    try {
      await login(trimmedEmail, password);
      setIsError(false);
      setMessage("Berhasil! Login berhasil.");
    } catch (e: any) {
      setIsError(true);
      setMessage("Gagal login: " + (e?.message ?? "Coba lagi."));
    } finally {
      setLoading(false);
    }
  };

  const { onboardingDone, setNextAfterOnboarding } = useUser();

  // Yang belum onboarding diisi dulu maskot dkk, baru ke Register
  const handleSignUp = () => {
    if (onboardingDone) {
      router.replace("/register");
    } else {
      setNextAfterOnboarding("register");
      router.push("/choose-starter");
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

        <Text style={s.title}>Selamat datang kembali</Text>

        <AuthInput
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <AuthInput
          placeholder="Password"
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
          onPress={handleLogin}
          disabled={loading}
          activeOpacity={0.8}
        >
          <Text style={s.buttonText}>{loading ? "LOADING..." : "LOGIN"}</Text>
        </TouchableOpacity>

        <View style={s.switchRow}>
          <Text style={s.switchText}>BELUM PUNYA AKUN? </Text>
          <TouchableOpacity onPress={handleSignUp}>
            <Text style={s.switchLink}>DAFTAR</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}