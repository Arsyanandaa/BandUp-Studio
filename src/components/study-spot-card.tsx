import { useAuth } from "@/context/auth-context";
import { successHaptic } from "@/lib/haptics";
import { supabase } from "@/lib/supabase";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

const ui = {
  card: "#0E1A4F",
  cardBorder: "#1F3A9E",
  accent: "#8B93FF",
  text: "#FFFFFF",
  muted: "#9AA3D9",
  danger: "#FF6B6B",
};

type Props = {
  city: string | null;
  onSaved?: () => void;
};

export function StudySpotCard({ city, onSaved }: Props) {
  const { session } = useAuth();

  const [status, setStatus] = useState<Location.PermissionStatus | null>(null);
  const [canAskAgain, setCanAskAgain] = useState(true);
  const [location, setLocation] = useState<Location.LocationObject | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getLocation = async () => {
    setLoading(true);
    setError(null);
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      setStatus(perm.status);
      setCanAskAgain(perm.canAskAgain);
      if (perm.status !== Location.PermissionStatus.GRANTED) return;

      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setLocation(loc);

      let cityName: string | null = null;
      try {
        const [place] = await Location.reverseGeocodeAsync(loc.coords);
        cityName = place?.city ?? place?.subregion ?? place?.region ?? null;
      } catch {}

      if (cityName && session) {
        const { error: dbError } = await supabase
          .from("profiles")
          .update({ location_city: cityName })
          .eq("id", session.user.id);
        if (dbError) throw dbError;
        onSaved?.();
      }
      successHaptic();
    } catch (e: any) {
      setError(e.message ?? "Gagal mengambil lokasi.");
    } finally {
      setLoading(false);
    }
  };

  const denied = status === Location.PermissionStatus.DENIED;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Ionicons name="location" size={24} color={ui.accent} />
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{city ?? "Lokasi belajarmu"}</Text>
          <Text style={styles.sub}>
            {city ? "Kota tersimpan di profil" : "Belum ada lokasi"}
          </Text>
        </View>
      </View>

      {denied ? (
        <View style={styles.block}>
          <Text style={styles.warn}>Izin lokasi ditolak.</Text>
          <Pressable
            style={styles.btn}
            onPress={() =>
              canAskAgain ? getLocation() : Linking.openSettings()
            }
          >
            <Text style={styles.btnText}>
              {canAskAgain ? "Minta izin lagi" : "Buka pengaturan"}
            </Text>
          </Pressable>
        </View>
      ) : null}

      {location ? (
        <View style={styles.coords}>
          <Row label="Latitude" value={location.coords.latitude.toFixed(5)} />
          <Row label="Longitude" value={location.coords.longitude.toFixed(5)} />
          <Row
            label="Akurasi"
            value={
              location.coords.accuracy != null
                ? `±${Math.round(location.coords.accuracy)} m`
                : "-"
            }
          />
        </View>
      ) : null}

      {error ? <Text style={styles.warn}>{error}</Text> : null}

      {!denied ? (
        <Pressable style={styles.btn} onPress={getLocation} disabled={loading}>
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.btnText}>
              {location ? "Perbarui lokasi" : "Deteksi lokasi saya"}
            </Text>
          )}
        </Pressable>
      ) : null}
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: ui.card,
    borderColor: ui.cardBorder,
    borderWidth: 1,
    borderRadius: 20,
    marginHorizontal: 20,
    padding: 16,
  },
  header: { flexDirection: "row", alignItems: "center", gap: 12 },
  title: { color: ui.text, fontSize: 16, fontWeight: "700" },
  sub: { color: ui.muted, fontSize: 12, marginTop: 2 },
  block: { marginTop: 12 },
  coords: {
    marginTop: 14,
    backgroundColor: "#07103A",
    borderRadius: 14,
    padding: 12,
    gap: 6,
  },
  row: { flexDirection: "row", justifyContent: "space-between" },
  rowLabel: { color: ui.muted, fontSize: 13 },
  rowValue: { color: ui.text, fontSize: 13, fontWeight: "600" },
  warn: { color: ui.danger, fontSize: 13, marginTop: 10 },
  btn: {
    backgroundColor: "#4A57E0",
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: "center",
    marginTop: 14,
  },
  btnText: { color: "#fff", fontWeight: "700" },
});
