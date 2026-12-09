import { welcomeStyles as s } from "@/styles/welcome";
import { router } from "expo-router";
import { Image, Text, TouchableOpacity, View } from "react-native";

export default function WelcomeScreen() {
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
        <TouchableOpacity
          style={s.button}
          activeOpacity={0.8}
          onPress={() => router.push("/register")}
        >
          <Text style={s.buttonText}>SIGN UP</Text>
        </TouchableOpacity>

        <View style={s.loginRow}>
          <Text style={s.loginText}>SUDAH PUNYA AKUN? </Text>
          <TouchableOpacity onPress={() => router.push("/login")}>
            <Text style={s.loginLink}>LOG IN</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}