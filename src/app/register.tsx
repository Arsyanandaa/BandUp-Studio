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
import { resetTo } from "../lib/navigation";
import AuthInput from "../components/AuthInput";
import { supabase } from "../lib/supabase";
import { authColors, authStyles as s } from "../styles/auth";

export default function RegisterScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  const handleRegister = async () => {
    setLoading(true);
    setMessage("");
    const { error } = await supabase.auth.signUp({ email, password });
    setLoading(false);

    if (error) {
      setIsError(true);
      setMessage("Gagal daftar: " + error.message);
    } else {
      setIsError(false);
      setMessage("Berhasil! Akun berhasil dibuat.");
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