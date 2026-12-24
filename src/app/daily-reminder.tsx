import { disableDailyReminder, enableDailyReminder, getDailySetting } from "@/lib/notify";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Switch, Text, TextInput, TouchableOpacity, View } from "react-native";

const inputStyle = { borderWidth: 1, borderColor: "#9B7EDE", borderRadius: 12, padding: 12, width: 80, textAlign: "center" as const, fontSize: 22, color: "black" };

export default function DailyReminder() {
  const [enabled, setEnabled] = useState(false);
  const [hour, setHour] = useState("19");
  const [minute, setMinute] = useState("00");

  useEffect(() => {
    getDailySetting().then((s) => {
      setEnabled(s.enabled);
      setHour(String(s.hour).padStart(2, "0"));
      setMinute(String(s.minute).padStart(2, "0"));
    });
  }, []);

  const toggle = async (value: boolean) => {
    const h = Number(hour);
    const m = Number(minute);
    if (hour === "" || minute === "" || !Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) {
      Alert.alert("Jam tidak valid", "Isi jam 0-23 dan menit 0-59.");
      return;
    }

    if (value) {
      const ok = await enableDailyReminder(h, m);
      if (!ok) {
        Alert.alert("Izin ditolak", "Aktifkan izin notifikasi dulu.");
        return;
      }
    } else {
      await disableDailyReminder(h, m);
    }
    setEnabled(value);
  };

  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center", gap: 20, padding: 24, backgroundColor: "white" }}>
      <Text style={{ fontSize: 22, fontWeight: "700", color: "black" }}>Pengingat Harian</Text>

      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <TextInput style={inputStyle} value={hour} onChangeText={setHour} keyboardType="number-pad" maxLength={2} editable={!enabled} />
        <Text style={{ fontSize: 22, color: "black" }}>:</Text>
        <TextInput style={inputStyle} value={minute} onChangeText={setMinute} keyboardType="number-pad" maxLength={2} editable={!enabled} />
      </View>

      <Switch value={enabled} onValueChange={toggle} />
      <Text style={{ color: "black" }}>{enabled ? `Aktif setiap jam ${hour}:${minute}` : "Nonaktif"}</Text>

      <TouchableOpacity onPress={() => router.back()}>
        <Text style={{ color: "#9B7EDE", fontWeight: "600" }}>Kembali</Text>
      </TouchableOpacity>
    </View>
  );
}