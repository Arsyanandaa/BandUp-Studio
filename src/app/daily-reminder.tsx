import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { showNotice } from "@/lib/confirm";
import { errorHaptic, selectionHaptic, successHaptic, tapHaptic } from "@/lib/haptics";
import {
  REMINDER_SKILLS,
  type ReminderSkill,
  disableDailyReminder,
  enableDailyReminder,
  getDailySetting,
} from "@/lib/notify";
import { adminColors, adminStyles as s } from "@/styles/admin";

const PRESETS = [
  { label: "Pagi", hour: "07", minute: "00" },
  { label: "Siang", hour: "12", minute: "30" },
  { label: "Sore", hour: "17", minute: "00" },
  { label: "Malam", hour: "19", minute: "00" },
  { label: "Santai", hour: "21", minute: "00" },
];

export default function DailyReminder() {
  const insets = useSafeAreaInsets();
  const [enabled, setEnabled] = useState(false);
  const [hour, setHour] = useState("19");
  const [minute, setMinute] = useState("00");
  const [skill, setSkill] = useState<ReminderSkill>("reading");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getDailySetting().then((saved) => {
      setEnabled(saved.enabled);
      setHour(String(saved.hour).padStart(2, "0"));
      setMinute(String(saved.minute).padStart(2, "0"));
      setSkill(saved.skill ?? "reading");
    });
  }, []);

  const parseTime = () => {
    const h = Number(hour);
    const m = Number(minute);
    if (
      hour.trim() === "" ||
      minute.trim() === "" ||
      !Number.isInteger(h) ||
      !Number.isInteger(m) ||
      h < 0 ||
      h > 23 ||
      m < 0 ||
      m > 59
    ) {
      return null;
    }
    return { h, m };
  };

  const applySchedule = async (nextEnabled: boolean, targetHour?: string, targetMinute?: string, targetSkill?: ReminderSkill) => {
    const hh = targetHour ?? hour;
    const mm = targetMinute ?? minute;
    const chosenSkill = targetSkill ?? skill;

    const h = Number(hh);
    const m = Number(mm);
    if (
      hh.trim() === "" ||
      mm.trim() === "" ||
      !Number.isInteger(h) ||
      !Number.isInteger(m) ||
      h < 0 ||
      h > 23 ||
      m < 0 ||
      m > 59
    ) {
      errorHaptic();
      showNotice("Jam tidak valid", "Isi jam antara 0–23 dan menit antara 0–59.");
      return;
    }

    if (Platform.OS === "web" && nextEnabled) {
      showNotice("Khusus HP", "Pengingat harian hanya bisa dijadwalkan di aplikasi Android / iOS.");
      return;
    }

    setSaving(true);
    try {
      const paddedH = String(h).padStart(2, "0");
      const paddedM = String(m).padStart(2, "0");
      setHour(paddedH);
      setMinute(paddedM);

      if (nextEnabled) {
        const ok = await enableDailyReminder(h, m, chosenSkill);
        if (!ok) {
          errorHaptic();
          showNotice("Izin ditolak", "Aktifkan izin notifikasi dulu di pengaturan HP.");
          return;
        }
        successHaptic();
      } else {
        await disableDailyReminder(h, m, chosenSkill);
        tapHaptic();
      }
      setEnabled(nextEnabled);
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = (value: boolean) => {
    applySchedule(value);
  };

  const handlePreset = (p: (typeof PRESETS)[number]) => {
    selectionHaptic();
    setHour(p.hour);
    setMinute(p.minute);
    if (enabled) {
      applySchedule(true, p.hour, p.minute, skill);
    }
  };

  const handleSkillChange = (nextSkill: ReminderSkill) => {
    selectionHaptic();
    setSkill(nextSkill);
    if (enabled) {
      applySchedule(true, hour, minute, nextSkill);
    }
  };

  const activeSkill = REMINDER_SKILLS.find((item) => item.value === skill) ?? REMINDER_SKILLS[0];
  const validPreview = parseTime();

  return (
    <View style={s.screen}>
      <AdminHeader title="Pengingat Harian" subtitle="Jaga konsistensi belajar IELTS" />

      <ScrollView
        contentContainerStyle={[s.content, { paddingBottom: Math.max(insets.bottom, 16) + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Status Card */}
        <View style={[s.card, styles.statusCard]}>
          <View style={[styles.statusIcon, enabled && styles.statusIconActive]}>
            <Ionicons
              name={enabled ? "alarm" : "alarm-outline"}
              size={24}
              color={enabled ? adminColors.success : adminColors.muted}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.statusTitle}>
              {enabled ? `Aktif pukul ${hour}:${minute}` : "Pengingat Nonaktif"}
            </Text>
            <Text style={styles.statusSub}>
              {enabled
                ? `Setiap hari · Fokus ${activeSkill.label}`
                : "Aktifkan switch untuk mulai menerima pengingat harian."}
            </Text>
          </View>
          <Switch
            value={enabled}
            onValueChange={handleToggle}
            disabled={saving}
            trackColor={{ false: adminColors.borderSoft, true: adminColors.action }}
            thumbColor={enabled ? adminColors.primary : adminColors.muted}
          />
        </View>

        {/* Time Input */}
        <Text style={s.sectionLabel}>Waktu Pengingat (24 Jam)</Text>
        <View style={s.card}>
          <View style={styles.timeRow}>
            <View style={styles.timeBox}>
              <Text style={styles.timeLabel}>Jam</Text>
              <TextInput
                value={hour}
                onChangeText={setHour}
                keyboardType="number-pad"
                maxLength={2}
                editable={!saving}
                style={styles.timeInput}
              />
            </View>
            <Text style={styles.colon}>:</Text>
            <View style={styles.timeBox}>
              <Text style={styles.timeLabel}>Menit</Text>
              <TextInput
                value={minute}
                onChangeText={setMinute}
                keyboardType="number-pad"
                maxLength={2}
                editable={!saving}
                style={styles.timeInput}
              />
            </View>
          </View>

          <Text style={styles.presetHeading}>Pilih cepat</Text>
          <View style={s.chipRow}>
            {PRESETS.map((p) => {
              const isSelected = hour === p.hour && minute === p.minute;
              return (
                <Pressable
                  key={p.label}
                  onPress={() => handlePreset(p)}
                  style={[s.chip, isSelected && s.chipActive]}
                >
                  <Text style={[s.chipText, isSelected && s.chipTextActive]}>
                    {p.label} · {p.hour}:{p.minute}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Focus Skill */}
        <Text style={s.sectionLabel}>Fokus Latihan</Text>
        <View style={s.card}>
          <View style={s.chipRow}>
            {REMINDER_SKILLS.map((item) => {
              const isSelected = skill === item.value;
              return (
                <Pressable
                  key={item.value}
                  onPress={() => handleSkillChange(item.value)}
                  style={[s.chip, isSelected && s.chipActive]}
                >
                  <Text style={[s.chipText, isSelected && s.chipTextActive]}>{item.label}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.previewBox}>
            <Ionicons name="chatbubble-ellipses-outline" size={16} color={adminColors.primary} />
            <Text style={styles.previewText}>&ldquo;{activeSkill.body}&rdquo;</Text>
          </View>
        </View>

        {/* Save button */}
        <Pressable
          onPress={() => applySchedule(true)}
          disabled={saving || !validPreview}
          style={[s.primaryBtn, { marginTop: 22 }, (saving || !validPreview) && s.primaryBtnDisabled]}
        >
          <Ionicons name="checkmark-circle-outline" size={18} color={adminColors.text} />
          <Text style={s.primaryBtnText}>
            {enabled ? "Perbarui Jadwal Harian" : "Simpan & Aktifkan"}
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  statusCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  statusIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: adminColors.bgElevated,
    borderWidth: 1,
    borderColor: adminColors.borderSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  statusIconActive: {
    backgroundColor: "rgba(59, 214, 113, 0.14)",
    borderColor: "rgba(59, 214, 113, 0.45)",
  },
  statusTitle: {
    fontFamily: "Poppins_700Bold",
    fontSize: 15,
    color: adminColors.text,
  },
  statusSub: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: adminColors.muted,
    marginTop: 1,
  },
  timeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  timeBox: {
    alignItems: "center",
    gap: 6,
  },
  timeLabel: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 12,
    color: adminColors.muted,
  },
  timeInput: {
    width: 92,
    backgroundColor: adminColors.bgElevated,
    borderWidth: 1.5,
    borderColor: adminColors.primary,
    borderRadius: 16,
    paddingVertical: 14,
    textAlign: "center",
    fontFamily: "Poppins_700Bold",
    fontSize: 30,
    color: adminColors.text,
  },
  colon: {
    fontFamily: "Poppins_700Bold",
    fontSize: 30,
    color: adminColors.primary,
    marginTop: 20,
  },
  presetHeading: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 12,
    color: adminColors.muted,
    marginTop: 18,
    marginBottom: 8,
  },
  previewBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: adminColors.bgElevated,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: adminColors.borderSoft,
    padding: 12,
    marginTop: 14,
  },
  previewText: {
    flex: 1,
    fontFamily: "Poppins_400Regular",
    fontSize: 12.5,
    color: adminColors.muted,
    fontStyle: "italic",
  },
});
