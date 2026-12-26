import { ImageSourcePropType } from "react-native";

export type Starter = {
  id: string;
  title: string;
  subtitle: string;
  image: ImageSourcePropType;
};

export const STARTERS: Starter[] = [
  { id: "owl", title: "Owl Scholar", subtitle: "+10% XP di Reading", image: require("../../assets/images/owl-scholar.png") },
  { id: "cat", title: "Ninja Cat", subtitle: "+15 detik waktu Speaking", image: require("../../assets/images/ninja-cat.png") },
  { id: "fox", title: "Robo Fox", subtitle: "1 nyawa ekstra per hari", image: require("../../assets/images/robo-fox.png") },
];
