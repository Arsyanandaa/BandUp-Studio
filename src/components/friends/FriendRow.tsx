import type { FriendProfile } from "@/lib/api";
import { friendStyles as s } from "@/styles/friends";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

type Props = {
  user: FriendProfile;
  subtitle?: string;
  onPress?: () => void;
  right?: ReactNode;
};

// Baris avatar + nama, dipakai di daftar teman, hasil pencarian, dan request
export default function FriendRow({ user, subtitle, onPress, right }: Props) {
  return (
    <Pressable style={s.row} onPress={onPress} disabled={!onPress}>
      {user.avatar_url ? (
        <Image source={{ uri: user.avatar_url }} style={s.avatar} contentFit="cover" />
      ) : (
        <View style={[s.avatar, s.avatarEmpty]}>
          <Ionicons name="person" size={22} color="#9AA3D9" />
        </View>
      )}
      <View style={s.rowText}>
        <Text style={s.name} numberOfLines={1}>
          {user.name}
        </Text>
        {subtitle ? (
          <Text style={s.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </Pressable>
  );
}
