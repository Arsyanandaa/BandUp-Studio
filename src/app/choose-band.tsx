import { onboardingstyles } from "@/styles/onboarding-band";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { ImageBackground, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import StepProgress from "../components/StepProgress";
import { useUser } from "../context/user-context";
import PrimaryButton from "../components/PrimaryButton";

type BandOption = {
  id: string;
  label: string;
};

const bandOptions: BandOption[] = [
  { id: "7.0", label: "7.0+" },
  { id: "6.5", label: "6.5" },
  { id: "6.0", label: "6.0" },
  { id: "5.5", label: "5.5" },
];

const ChooseBandScreen = () => {
  const { targetBand: selectedBand, setTargetBand: setSelectedBand } = useUser();
  const insets = useSafeAreaInsets();

  const handleSelectBand = (id: string) => {
    setSelectedBand(id);
  };

  const handleNext = () => {
    if (!selectedBand) return;
    router.push("/daily-goal");
  };
  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/your-name");
    }
  };

  return (
    <ImageBackground source={require("../../assets/images/bg-night.jpg")} resizeMode="cover" style={onboardingstyles.Background}>
      <View style={{ position: "absolute", top: insets.top + 20, left: 24, right: 24 }}>
        <StepProgress step={3} />
      </View>

      <View style={onboardingstyles.header}>
        <Text style={onboardingstyles.heading}>Target IELTS lu berapa?</Text>
        <Text style={onboardingstyles.subtitle}>Tentukan tujuanmu, bisa diubah nanti.</Text>
      </View>

      <View style={onboardingstyles.bandGrid}>
        {bandOptions.map((band) => {
          const isSelected = selectedBand === band.id;

          return (
            <Pressable key={band.id} style={[onboardingstyles.bandBox, isSelected && onboardingstyles.bandBoxSelected]} onPress={() => handleSelectBand(band.id)}>
              <Text style={[onboardingstyles.bandText, isSelected && onboardingstyles.bandTextSelected]}>{band.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={{ marginTop: "auto", marginBottom: 4 }}>
        <PrimaryButton title="Lanjut" onPress={handleNext} disabled={!selectedBand} />
      </View>

      <Pressable style={[onboardingstyles.backButton, { marginTop: insets.top + 36 }]} onPress={handleBack} hitSlop={12}>
        <Ionicons name="chevron-back" size={28} color="#FFFFFF" />
      </Pressable>
    </ImageBackground>
  );
};

export default ChooseBandScreen;
