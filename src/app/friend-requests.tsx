import Background from "@/components/friends/Background";
import FriendRow from "@/components/friends/FriendRow";
import { useAuth } from "@/context/auth-context";
import { acceptFriendRequest, getFriendRequests, rejectFriendRequest, type FriendRequest } from "@/lib/api";
import { friendStyles as s } from "@/styles/friends";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const message = (error: unknown) => (error instanceof Error ? error.message : "Terjadi kesalahan.");

export default function FriendRequests() {
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const userId = session?.user.id;

  const [requests, setRequests] = useState<FriendRequest[] | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!userId) return;
    try {
      setRequests(await getFriendRequests());
      setError("");
    } catch (e) {
      setError(message(e));
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const respond = async (item: FriendRequest, accept: boolean) => {
    setBusyId(item.id);
    try {
      await (accept ? acceptFriendRequest(item.id) : rejectFriendRequest(item.id));
      setRequests((current) => current?.filter((r) => r.id !== item.id) ?? null);
      if (accept) Alert.alert("Teman ditambahkan", `Sekarang lu temenan sama ${item.user.name}.`);
    } catch (e) {
      Alert.alert("Gagal", message(e));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <View style={s.screen}>
      <Background />
      <ScrollView contentContainerStyle={[s.content, { paddingTop: insets.top + 20 }]}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="chevron-back" size={26} color="#fff" />
        </Pressable>
        <Text style={s.title}>Request</Text>
      </View>

      {error ? <Text style={s.error}>{error}</Text> : null}

      {requests?.length === 0 ? <Text style={s.hint}>Belum ada request pertemanan.</Text> : null}

      {requests?.map((item) => (
        <FriendRow
          key={item.id}
          user={item.user}
          subtitle="Mau berteman"
          right={
            <View style={s.actions}>
              <Pressable style={s.action} disabled={busyId !== null} onPress={() => void respond(item, true)}>
                <Text style={s.actionText}>Terima</Text>
              </Pressable>
              <Pressable
                style={[s.action, s.actionGhost]}
                disabled={busyId !== null}
                onPress={() => void respond(item, false)}
              >
                <Text style={s.actionText}>Tolak</Text>
              </Pressable>
            </View>
          }
        />
      ))}
      </ScrollView>
    </View>
  );
}
