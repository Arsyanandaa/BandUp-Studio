import { useAuth } from "@/context/auth-context";
import { getActiveChat } from "@/lib/active-chat";
import { getFriendUpdates, type FriendUpdates } from "@/lib/api";
import { notifySocial, prepareSocialNotifications } from "@/lib/notify";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect } from "react";
import { AppState } from "react-native";

const POLL_MS = 8000;

// Yang sudah pernah diberitahukan, disimpan per akun
type Seen = {
  requestIds: number[];
  friendIds: number[];
  lastMessageId: number;
};

async function announce(key: string, data: FriendUpdates) {
  const raw = await AsyncStorage.getItem(key);
  // Pertama kali di HP ini: teman lama nggak dinotifikasi, request dan pesan yang belum dibaca iya
  const seen: Seen = raw
    ? JSON.parse(raw)
    : { requestIds: [], friendIds: data.friends.map((f) => f.id), lastMessageId: 0 };

  const requests = data.requests.filter((r) => !seen.requestIds.includes(r.id));
  const friends = data.friends.filter((f) => !seen.friendIds.includes(f.id));
  const messages = data.unread.filter((m) => m.id > seen.lastMessageId);

  await AsyncStorage.setItem(
    key,
    JSON.stringify({
      requestIds: data.requests.map((r) => r.id),
      friendIds: data.friends.map((f) => f.id),
      lastMessageId: Math.max(seen.lastMessageId, ...data.unread.map((m) => m.id)),
    } satisfies Seen),
  );

  for (const item of requests) {
    await notifySocial("Request pertemanan", `${item.user.name} mau berteman sama lu.`, "/friend-requests");
  }
  for (const friend of friends) {
    await notifySocial("Teman berhasil ditambahkan", `Sekarang lu temenan sama ${friend.name}.`, "/(tabs)/friends");
  }

  // Satu notifikasi per pengirim, isinya pesan terbaru (unread urut dari yang paling baru)
  const chatOpen = AppState.currentState === "active" ? getActiveChat() : null;
  const notified = new Set<number>();
  for (const message of messages) {
    if (message.sender_id === chatOpen || notified.has(message.sender_id)) continue;
    notified.add(message.sender_id);
    await notifySocial(`Pesan dari ${message.sender_name}`, message.body, "/chat", {
      id: String(message.sender_id),
      name: message.sender_name,
    });
  }
}

// Cek server berkala selama app jalan. Bukan push, jadi nggak nyampe kalau app ditutup.
export default function FriendNotifier() {
  const { session } = useAuth();
  const userId = session?.user.id;

  useEffect(() => {
    if (!userId) return;

    let active = true;
    let busy = false;
    const key = `bandup.social.${userId}`;

    const check = async () => {
      if (busy) return;
      busy = true;
      try {
        const data = await getFriendUpdates();
        if (active) await announce(key, data);
      } catch {
        // server lagi nggak bisa dihubungi, coba lagi nanti
      } finally {
        busy = false;
      }
    };

    void prepareSocialNotifications().then(check);
    const timer = setInterval(check, POLL_MS);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void check();
    });

    return () => {
      active = false;
      clearInterval(timer);
      subscription.remove();
    };
  }, [userId]);

  return null;
}
