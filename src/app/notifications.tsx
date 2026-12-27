import { clearUnreadNotificationCount } from "@/lib/notification-badge";
import { getPushToken, notifyLater, notifyNow } from "@/lib/notify";
import { useEffect, useState } from "react";
import { Share, Text, TouchableOpacity, View } from "react-native";

function Button({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} style={{ backgroundColor: "#9B7EDE", padding: 14, borderRadius: 12 }}>
      <Text style={{ color: "white", textAlign: "center", fontWeight: "600" }}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function NotificationsScreen() {
  const [token, setToken] = useState("");

  useEffect(() => {
    void clearUnreadNotificationCount();
  }, []);

  const handleToken = async () => {
    try {
      const result = await getPushToken();
      console.log("Push token:", result);
      setToken(result);
    } catch (e) {
      setToken(`Gagal: ${(e as Error).message}`);
    }
  };

  return (
    <View style={{ flex: 1, justifyContent: "center", gap: 12, padding: 24, backgroundColor: "white" }}>
      <Button label="Notif Sekarang" onPress={notifyNow} />
      <Button label="Ingetin 10 Detik Lagi" onPress={() => notifyLater(10)} />
      <Button label="Ambil Push Token" onPress={handleToken} />
      {token !== "" && (
        <>
          <Text selectable style={{ color: "black" }}>{token}</Text>
          <Button label="Bagikan Token" onPress={() => Share.share({ message: token })} />
        </>
      )}
    </View>
  );
}