import Background from "@/components/friends/Background";
import { useAuth } from "@/context/auth-context";
import { setActiveChat } from "@/lib/active-chat";
import { getMessages, sendMessage, type ChatMessage } from "@/lib/api";
import { tapHaptic } from "@/lib/haptics";
import { chatStyles as c } from "@/styles/chat";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, AppState, FlatList, KeyboardAvoidingView, Pressable, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const POLL_MS = 3000;

const clock = (iso: string) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
};

// Gabung tanpa dobel, urut dari yang paling baru (FlatList-nya inverted)
const merge = (current: ChatMessage[], incoming: ChatMessage[]) => {
  const map = new Map(current.map((m) => [m.id, m]));
  incoming.forEach((m) => map.set(m.id, m));
  return [...map.values()].sort((a, b) => b.id - a.id);
};

export default function Chat() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string; name?: string }>();
  const friendId = Number(params.id);
  const { session } = useAuth();
  const userId = session?.user.id;

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  useFocusEffect(
    useCallback(() => {
      if (!userId || !friendId) return;

      let active = true;
      let busy = false;
      // Cuma maju dari hasil ambil pesan, biar pesan masuk nggak kelewat gara-gara kita baru kirim
      let lastId = 0;
      setActiveChat(friendId);
      setMessages([]);

      const load = async () => {
        // Jangan tandai dibaca kalau app lagi di background
        if (busy || AppState.currentState === "background") return;
        busy = true;
        try {
          const incoming = await getMessages(friendId, lastId);
          if (!active) return;
          if (incoming.length) {
            lastId = incoming[incoming.length - 1].id;
            setMessages((current) => merge(current, incoming));
          }
          setError("");
        } catch (e) {
          if (active) setError(e instanceof Error ? e.message : "Gagal memuat pesan.");
        } finally {
          busy = false;
        }
      };

      void load();
      const timer = setInterval(load, POLL_MS);

      return () => {
        active = false;
        clearInterval(timer);
        setActiveChat(null);
      };
    }, [friendId, userId]),
  );

  const send = async () => {
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      const message = await sendMessage(friendId, body);
      setMessages((current) => merge(current, [message]));
      setText("");
      tapHaptic();
    } catch (e) {
      Alert.alert("Pesan gagal dikirim", e instanceof Error ? e.message : "Coba lagi ya.");
    } finally {
      setSending(false);
    }
  };

  // Bisa dibuka dari notifikasi, jadi belum tentu ada halaman sebelumnya
  const back = () => (router.canGoBack() ? router.back() : router.replace("/(tabs)/friends"));

  return (
    <View style={c.screen}>
      <Background />
      <KeyboardAvoidingView style={c.flex} behavior="padding">
      <View style={[c.header, { paddingTop: insets.top + 12 }]}>
        <Pressable onPress={back} hitSlop={12}>
          <Ionicons name="chevron-back" size={26} color="#fff" />
        </Pressable>
        <Text style={c.title} numberOfLines={1}>
          {params.name ?? "Chat"}
        </Text>
      </View>

      {error ? <Text style={c.error}>{error}</Text> : null}
      {!userId ? <Text style={c.empty}>Login dulu buat chat.</Text> : null}

      <FlatList
        inverted={messages.length > 0}
        data={messages}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={c.list}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={userId && !error ? <Text style={c.empty}>Belum ada pesan. Sapa duluan.</Text> : undefined}
        renderItem={({ item }) => {
          const mine = item.sender_id === userId;
          return (
            <View style={[c.bubble, mine ? c.mine : c.theirs]}>
              <Text style={c.body}>{item.body}</Text>
              <Text style={c.time}>{clock(item.created_at)}</Text>
            </View>
          );
        }}
      />

      <View style={[c.composer, { paddingBottom: insets.bottom + 10 }]}>
        <TextInput
          style={c.input}
          value={text}
          onChangeText={setText}
          placeholder="Tulis pesan"
          placeholderTextColor="#9AA3D9"
          multiline
          maxLength={1000}
        />
        <Pressable
          style={[c.send, (!text.trim() || sending) && c.sendOff]}
          onPress={() => void send()}
          disabled={!text.trim() || sending || !userId}
          accessibilityLabel="Kirim"
        >
          <Ionicons name="send" size={18} color="#fff" />
        </Pressable>
      </View>
      </KeyboardAvoidingView>
    </View>
  );
}
