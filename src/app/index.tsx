import { welcomeStyles as s } from "@/styles/welcome";
import { useAuth } from "@/context/auth-context";
import { useUser } from "@/context/user-context";
import { Redirect, router } from "expo-router";
import { Image, Text, TouchableOpacity, View } from "react-native";

export default function WelcomeScreen() {
  const { session, loading } = useAuth();
  const { ready, onboardingDone, setNextAfterOnboarding } = useUser();

  // Tunggu data dibaca dulu, biar Welcome tidak kedip buat user lama
  if (loading || !ready) return <View style={s.container} />;
  if (session || onboardingDone) return <Redirect href="/(tabs)/home" />;

  const handleStart = () => {
    setNextAfterOnboarding(null);
    router.push("/choose-starter");
  };

  return (
    <View style={s.container}>
      <View style={s.top}>
        <Image
          source={require("../../assets/images/welcome-illustration.jpg")}
          style={s.illustration}
          resizeMode="contain"
        />
      </View>

      <View style={s.middle}>
        <Text style={s.title}>Siap naik band IELTS?</Text>
        <Text style={s.subtitle}>
          Belajar IELTS jadi lebih seru, satu misi demi satu misi.
        </Text>
      </View>

      <View style={s.bottom}>
        <TouchableOpacity style={s.button} activeOpacity={0.8} onPress={handleStart}>
          <Text style={s.buttonText}>MULAI</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={s.buttonOutline}
          activeOpacity={0.8}
          onPress={() => router.push("/login")}
        >
          <Text style={s.buttonOutlineText}>LOGIN</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}