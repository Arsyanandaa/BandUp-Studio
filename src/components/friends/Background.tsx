import { homeAssets } from "@/constants/homeAssets";
import { homeStyles } from "@/styles/home";
import { Image } from "react-native";

// Background yang sama dengan Home
export default function Background() {
  return <Image source={homeAssets.background} style={homeStyles.background} resizeMode="cover" />;
}
