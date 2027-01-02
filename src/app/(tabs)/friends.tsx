import Background from "@/components/friends/Background";
import FriendRow from "@/components/friends/FriendRow";
import { useAuth } from "@/context/auth-context";
import {
  getFriendRequests,
  getFriends,
  searchUsers,
  sendFriendRequest,
  type Friend,
  type UserSearchResult,
} from "@/lib/api";
import { friendStyles as s } from "@/styles/friends";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, RefreshControl, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const message = (error: unknown) => (error instanceof Error ? error.message : "Terjadi kesalahan.");

export default function Friends() {
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const userId = session?.user.id;

  const [friends, setFriends] = useState<Friend[]>([]);
  const [requestCount, setRequestCount] = useState(0);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<UserSearchResult[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const keyword = query.trim();

  const load = useCallback(async () => {
    if (!userId) {
      setFriends([]);
      setRequestCount(0);
      setQuery("");
      setResults(null);
      return;
    }
    try {
      const [list, requests] = await Promise.all([getFriends(), getFriendRequests()]);
      setFriends(list);
      setRequestCount(requests.length);
      setError("");
    } catch (e) {
      setError(message(e));
    }
  }, [userId]);

  useFocusEffect(
    useCallback(() => {
      void load();
      // Segarkan daftar selama halaman ini dibuka (pesan baru, request baru)
      const timer = setInterval(load, 5000);
      return () => clearInterval(timer);
    }, [load]),
  );

  // Cari setelah user berhenti ngetik sebentar
  useEffect(() => {
    setResults(null);
    if (!userId || keyword.length < 2) return;

    let active = true;
    const timer = setTimeout(async () => {
      try {
        const found = await searchUsers(keyword);
        if (active) {
          setResults(found);
          setError("");
        }
      } catch (e) {
        if (active) setError(message(e));
      }
    }, 400);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [keyword, userId]);

  const refresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const add = async (user: UserSearchResult) => {
    try {
      const { status } = await sendFriendRequest(user.id);
      const relation = status === "accepted" ? "friends" : "sent";
      setResults((current) => current?.map((item) => (item.id === user.id ? { ...item, relation } : item)) ?? null);
      if (status === "accepted") await load();
    } catch (e) {
      Alert.alert("Gagal menambah teman", message(e));
    }
  };

  const resultAction = (user: UserSearchResult) => {
    if (user.relation === "none") {
      return (
        <Pressable style={s.action} onPress={() => void add(user)}>
          <Text style={s.actionText}>Tambah</Text>
        </Pressable>
      );
    }
    if (user.relation === "received") {
      return (
        <Pressable style={s.action} onPress={() => router.push("/friend-requests")}>
          <Text style={s.actionText}>Lihat request</Text>
        </Pressable>
      );
    }
    return <Text style={s.subtitle}>{user.relation === "sent" ? "Terkirim" : "Teman"}</Text>;
  };

  if (!session) {
    return (
      <View style={[s.screen, s.center]}>
        <Background />
        <Ionicons name="people" size={56} color="#8E97FD" />
        <Text style={s.section}>Friends</Text>
        <Text style={s.hint}>Login dulu buat nambah teman dan chat bareng mereka.</Text>
        <Pressable style={s.action} onPress={() => router.push("/login")}>
          <Text style={s.actionText}>Login / Daftar</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={s.screen}>
      <Background />
      <ScrollView
      contentContainerStyle={[s.content, { paddingTop: insets.top + 20 }]}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor="#fff" />}
    >
      <View style={s.header}>
        <Text style={s.title}>Friends</Text>
        <Pressable style={s.requestButton} onPress={() => router.push("/friend-requests")}>
          <Ionicons name="person-add" size={16} color="#fff" />
          <Text style={s.actionText}>Request</Text>
          {requestCount > 0 && (
            <View style={s.badge}>
              <Text style={s.badgeText}>{requestCount}</Text>
            </View>
          )}
        </Pressable>
      </View>

      <View style={s.search}>
        <Ionicons name="search" size={18} color="#9AA3D9" />
        <TextInput
          style={s.searchInput}
          value={query}
          onChangeText={setQuery}
          placeholder="Cari nama teman"
          placeholderTextColor="#9AA3D9"
          autoCorrect={false}
          maxLength={50}
        />
        {query ? (
          <Pressable onPress={() => setQuery("")} hitSlop={10}>
            <Ionicons name="close-circle" size={18} color="#9AA3D9" />
          </Pressable>
        ) : null}
      </View>

      {error ? <Text style={s.error}>{error}</Text> : null}

      {keyword.length >= 2 ? (
        <>
          <Text style={s.section}>Hasil pencarian</Text>
          {results === null ? (
            <Text style={s.hint}>{error ? "Pencarian gagal." : "Mencari..."}</Text>
          ) : results.length === 0 ? (
            <Text style={s.hint}>Nggak ada user dengan nama itu.</Text>
          ) : (
            results.map((user) => (
              <FriendRow key={user.id} user={user} subtitle={user.email_masked} right={resultAction(user)} />
            ))
          )}
        </>
      ) : (
        <>
          <Text style={s.section}>Daftar teman ({friends.length})</Text>
          {friends.length === 0 ? (
            <Text style={s.hint}>Belum ada teman. Cari nama mereka di atas, terus pencet Tambah.</Text>
          ) : (
            friends.map((friend) => (
              <FriendRow
                key={friend.id}
                user={friend}
                subtitle={friend.last_message?.body ?? "Belum ada pesan"}
                onPress={() => router.push({ pathname: "/chat", params: { id: friend.id, name: friend.name } })}
                right={
                  friend.unread_count > 0 ? (
                    <View style={s.badge}>
                      <Text style={s.badgeText}>{friend.unread_count}</Text>
                    </View>
                  ) : null
                }
              />
            ))
          )}
        </>
      )}
      </ScrollView>
    </View>
  );
}
