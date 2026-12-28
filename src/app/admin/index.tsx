import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { LessonCard } from "@/components/admin/LessonCard";
import { QuestionCard } from "@/components/admin/QuestionCard";
import { confirmAction, showNotice } from "@/lib/confirm";
import { successHaptic, tapHaptic } from "@/lib/haptics";
import {
  deleteLesson,
  deleteQuestion,
  getAdminApiBaseUrl,
  getAdminMode,
  isApiConfigured,
  listLessons,
  listQuestions,
  resetMockAdminData,
  setForceMockMode,
} from "@/services/adminApi";
import { adminColors, adminStyles as s } from "@/styles/admin";
import {
  SKILL_CATEGORIES,
  type Lesson,
  type LessonStatus,
  type Question,
  type SkillCategory,
} from "@/types/admin";

type TabKey = "lessons" | "questions";

export default function AdminDashboardScreen() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<TabKey>("lessons");
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<SkillCategory | "all">("all");
  const [statusFilter, setStatusFilter] = useState<LessonStatus | "all">("all");
  const [lessonFilter, setLessonFilter] = useState<string>("all");

  const mode = getAdminMode();
  const apiUrl = getAdminApiBaseUrl();
  const apiConfigured = isApiConfigured();

  const loadAll = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const [lessonData, questionData] = await Promise.all([listLessons(), listQuestions()]);
      setLessons(lessonData);
      setQuestions(questionData);
    } catch (e: any) {
      setError(e?.message ?? "Gagal memuat data admin.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAll();
    }, [loadAll]),
  );

  const lessonTitleMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const l of lessons) map.set(l.id, l.title);
    return map;
  }, [lessons]);

  const questionCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const q of questions) {
      map.set(q.lessonId, (map.get(q.lessonId) ?? 0) + 1);
    }
    return map;
  }, [questions]);

  const stats = useMemo(() => {
    const publishedCount = lessons.filter((l) => l.status === "published").length;
    const draftCount = lessons.length - publishedCount;
    return {
      totalLessons: lessons.length,
      publishedCount,
      draftCount,
      totalQuestions: questions.length,
    };
  }, [lessons, questions]);

  const filteredLessons = useMemo(() => {
    const q = search.trim().toLowerCase();
    return lessons.filter((l) => {
      if (categoryFilter !== "all" && l.category !== categoryFilter) return false;
      if (statusFilter !== "all" && l.status !== statusFilter) return false;
      if (q && !l.title.toLowerCase().includes(q) && !l.description.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [lessons, search, categoryFilter, statusFilter]);

  const filteredQuestions = useMemo(() => {
    const query = search.trim().toLowerCase();
    return questions.filter((item) => {
      if (lessonFilter !== "all" && item.lessonId !== lessonFilter) return false;
      if (query) {
        const hay = `${item.prompt} ${item.explanation} ${lessonTitleMap.get(item.lessonId) ?? ""}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [questions, search, lessonFilter, lessonTitleMap]);

  const handleDeleteLesson = (lesson: Lesson) => {
    const count = questionCountMap.get(lesson.id) ?? 0;
    confirmAction(
      "Hapus Lesson?",
      `Lesson "${lesson.title}"${count > 0 ? ` beserta ${count} soal di dalamnya` : ""} akan dihapus.`,
      "Hapus",
      async () => {
        try {
          await deleteLesson(lesson.id);
          successHaptic();
          await loadAll(true);
        } catch (e: any) {
          showNotice("Gagal menghapus", e?.message ?? "Coba lagi.");
        }
      },
      true,
    );
  };

  const handleDeleteQuestion = (question: Question) => {
    confirmAction(
      "Hapus Soal?",
      `Soal "${question.prompt.slice(0, 60)}${question.prompt.length > 60 ? "..." : ""}" akan dihapus.`,
      "Hapus",
      async () => {
        try {
          await deleteQuestion(question.id);
          successHaptic();
          await loadAll(true);
        } catch (e: any) {
          showNotice("Gagal menghapus", e?.message ?? "Coba lagi.");
        }
      },
      true,
    );
  };

  const handleResetDummy = () => {
    confirmAction(
      "Reset Data Dummy?",
      "Semua perubahan dummy lokal akan dikembalikan ke data contoh awal.",
      "Reset",
      async () => {
        resetMockAdminData();
        setCategoryFilter("all");
        setStatusFilter("all");
        setLessonFilter("all");
        setSearch("");
        successHaptic();
        await loadAll(true);
      },
    );
  };

  const handleToggleMode = () => {
    if (!apiConfigured) {
      showNotice(
        "Mode Dummy Aktif",
        "Variabel EXPO_PUBLIC_API_URL belum diisi di file .env. Saat URL Laravel dari Arsya siap, isi EXPO_PUBLIC_API_URL lalu restart Expo untuk langsung menyambungkan CRUD ke API.",
      );
      return;
    }
    setForceMockMode(mode === "api");
    tapHaptic();
    loadAll(true);
  };

  const handleOpenAdd = () => {
    tapHaptic();
    if (tab === "lessons") {
      router.push("/admin/lessons/new" as any);
    } else {
      const targetLesson = lessonFilter !== "all" ? lessonFilter : lessons[0]?.id ?? "";
      router.push(
        (targetLesson ? `/admin/questions/new?lessonId=${encodeURIComponent(targetLesson)}` : "/admin/questions/new") as any,
      );
    }
  };

  const handleOpenLessonQuestions = (lessonId: string) => {
    tapHaptic();
    setLessonFilter(lessonId);
    setSearch("");
    setTab("questions");
  };

  return (
    <View style={s.screen}>
      <AdminHeader
        title="Panel Admin"
        subtitle="Kelola modul & bank soal"
        right={
          <Pressable onPress={() => loadAll(true)} style={styles.iconBtn} hitSlop={8}>
            <Ionicons name="refresh" size={18} color={adminColors.text} />
          </Pressable>
        }
      />

      <ScrollView
        contentContainerStyle={[s.content, { paddingBottom: Math.max(insets.bottom, 16) + 96 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadAll(true)}
            tintColor={adminColors.primary}
            colors={[adminColors.primary]}
          />
        }
      >
        {/* Banner sumber data */}
        <Pressable
          onPress={handleToggleMode}
          style={[
            styles.modeBanner,
            mode === "api" ? styles.modeBannerApi : styles.modeBannerMock,
          ]}
        >
          <View style={styles.modeBannerLeft}>
            <View
              style={[
                styles.modeDot,
                { backgroundColor: mode === "api" ? adminColors.success : adminColors.warning },
              ]}
            />
            <View style={{ flex: 1 }}>
              <Text style={styles.modeTitle}>
                {mode === "api" ? "Terhubung ke API Laravel" : "Mode Data Dummy (Lokal)"}
              </Text>
              <Text style={styles.modeSub} numberOfLines={1}>
                {mode === "api"
                  ? apiUrl
                  : apiConfigured
                    ? "Ketuk untuk kembali ke mode API live"
                    : "Isi EXPO_PUBLIC_API_URL untuk mode live"}
              </Text>
            </View>
          </View>
          {mode === "mock" ? (
            <Pressable onPress={handleResetDummy} hitSlop={8} style={styles.resetPill}>
              <Ionicons name="refresh-circle-outline" size={14} color={adminColors.gold} />
              <Text style={styles.resetPillText}>Reset</Text>
            </Pressable>
          ) : (
            <Ionicons name="cloud-done-outline" size={20} color={adminColors.success} />
          )}
        </Pressable>

        {/* Ringkasan KPI */}
        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Ionicons name="layers" size={18} color={adminColors.primary} />
            <Text style={styles.statValue}>{stats.totalLessons}</Text>
            <Text style={styles.statLabel}>Total Lesson</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="checkmark-circle" size={18} color={adminColors.success} />
            <Text style={styles.statValue}>{stats.publishedCount}</Text>
            <Text style={styles.statLabel}>Published</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="document-text" size={18} color={adminColors.warning} />
            <Text style={styles.statValue}>{stats.draftCount}</Text>
            <Text style={styles.statLabel}>Draft</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="help-circle" size={18} color={adminColors.info} />
            <Text style={styles.statValue}>{stats.totalQuestions}</Text>
            <Text style={styles.statLabel}>Total Soal</Text>
          </View>
        </View>

        {/* Segmented Tab */}
        <View style={styles.tabWrap}>
          <Pressable
            onPress={() => {
              tapHaptic();
              setTab("lessons");
            }}
            style={[styles.tabItem, tab === "lessons" && styles.tabItemActive]}
          >
            <Ionicons
              name="layers-outline"
              size={16}
              color={tab === "lessons" ? adminColors.text : adminColors.muted}
            />
            <Text style={[styles.tabText, tab === "lessons" && styles.tabTextActive]}>
              Lessons ({lessons.length})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              tapHaptic();
              setTab("questions");
            }}
            style={[styles.tabItem, tab === "questions" && styles.tabItemActive]}
          >
            <Ionicons
              name="help-buoy-outline"
              size={16}
              color={tab === "questions" ? adminColors.text : adminColors.muted}
            />
            <Text style={[styles.tabText, tab === "questions" && styles.tabTextActive]}>
              Soal ({questions.length})
            </Text>
          </Pressable>
        </View>

        {/* Search bar */}
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={18} color={adminColors.muted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={tab === "lessons" ? "Cari judul atau deskripsi lesson..." : "Cari pertanyaan atau pembahasan..."}
            placeholderTextColor={adminColors.subtle}
            style={styles.searchInput}
          />
          {search ? (
            <Pressable onPress={() => setSearch("")} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={adminColors.muted} />
            </Pressable>
          ) : null}
        </View>

        {/* Filter chips */}
        {tab === "lessons" ? (
          <View style={styles.filterBlock}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
              <Pressable
                onPress={() => setCategoryFilter("all")}
                style={[s.chip, categoryFilter === "all" && s.chipActive]}
              >
                <Text style={[s.chipText, categoryFilter === "all" && s.chipTextActive]}>Semua Skill</Text>
              </Pressable>
              {SKILL_CATEGORIES.map((cat) => (
                <Pressable
                  key={cat.value}
                  onPress={() => setCategoryFilter(cat.value)}
                  style={[s.chip, categoryFilter === cat.value && s.chipActive]}
                >
                  <Ionicons
                    name={cat.icon}
                    size={13}
                    color={categoryFilter === cat.value ? adminColors.text : cat.color}
                  />
                  <Text style={[s.chipText, categoryFilter === cat.value && s.chipTextActive]}>{cat.label}</Text>
                </Pressable>
              ))}
            </ScrollView>

            <View style={s.chipRow}>
              {(["all", "published", "draft"] as const).map((st) => (
                <Pressable
                  key={st}
                  onPress={() => setStatusFilter(st)}
                  style={[s.chip, styles.smallChip, statusFilter === st && s.chipActive]}
                >
                  <Text style={[s.chipText, statusFilter === st && s.chipTextActive]}>
                    {st === "all" ? "Semua Status" : st === "published" ? "Published" : "Draft"}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
            <Pressable
              onPress={() => setLessonFilter("all")}
              style={[s.chip, lessonFilter === "all" && s.chipActive]}
            >
              <Text style={[s.chipText, lessonFilter === "all" && s.chipTextActive]}>Semua Lesson</Text>
            </Pressable>
            {lessons.map((l) => (
              <Pressable
                key={l.id}
                onPress={() => setLessonFilter(l.id)}
                style={[s.chip, lessonFilter === l.id && s.chipActive]}
              >
                <Text style={[s.chipText, lessonFilter === l.id && s.chipTextActive]} numberOfLines={1}>
                  {l.title}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        )}

        {/* Error banner */}
        {error ? (
          <View style={styles.errorBanner}>
            <Ionicons name="warning-outline" size={18} color={adminColors.danger} />
            <Text style={styles.errorBannerText}>{error}</Text>
            <Pressable onPress={() => loadAll()} hitSlop={8}>
              <Text style={styles.retryText}>Coba lagi</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Content list */}
        <View style={styles.list}>
          {loading ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="large" color={adminColors.primary} />
              <Text style={styles.loadingText}>Memuat data...</Text>
            </View>
          ) : tab === "lessons" ? (
            filteredLessons.length === 0 ? (
              <View style={s.emptyState}>
                <Ionicons name="layers-outline" size={32} color={adminColors.muted} />
                <Text style={s.emptyTitle}>Belum ada lesson yang cocok</Text>
                <Text style={s.emptySubtitle}>
                  Ubah filter pencarian atau tekan tombol tambah di bawah untuk membuat lesson baru.
                </Text>
              </View>
            ) : (
              filteredLessons.map((lesson) => (
                <LessonCard
                  key={lesson.id}
                  lesson={lesson}
                  questionCount={questionCountMap.get(lesson.id) ?? lesson.questionsCount ?? 0}
                  onEdit={() => router.push(`/admin/lessons/${lesson.id}` as any)}
                  onViewQuestions={() => handleOpenLessonQuestions(lesson.id)}
                  onDelete={() => handleDeleteLesson(lesson)}
                />
              ))
            )
          ) : filteredQuestions.length === 0 ? (
            <View style={s.emptyState}>
              <Ionicons name="help-circle-outline" size={32} color={adminColors.muted} />
              <Text style={s.emptyTitle}>Belum ada soal yang cocok</Text>
              <Text style={s.emptySubtitle}>
                Pilih lesson lain atau tekan tombol tambah di bawah untuk membuat soal pilihan ganda baru.
              </Text>
            </View>
          ) : (
            filteredQuestions.map((question) => (
              <QuestionCard
                key={question.id}
                question={question}
                lessonTitle={lessonTitleMap.get(question.lessonId) ?? "Lesson tidak ditemukan"}
                onEdit={() => router.push(`/admin/questions/${question.id}` as any)}
                onDelete={() => handleDeleteQuestion(question)}
              />
            ))
          )}
        </View>
      </ScrollView>

      {/* Floating Action Button */}
      <Pressable
        onPress={handleOpenAdd}
        style={({ pressed }) => [
          styles.fab,
          { bottom: Math.max(insets.bottom, 16) + 12 },
          pressed && styles.fabPressed,
        ]}
      >
        <Ionicons name="add" size={22} color={adminColors.text} />
        <Text style={styles.fabText}>{tab === "lessons" ? "Tambah Lesson" : "Tambah Soal"}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: adminColors.card,
    borderWidth: 1,
    borderColor: adminColors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  modeBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 14,
  },
  modeBannerApi: {
    backgroundColor: "rgba(59, 214, 113, 0.1)",
    borderColor: "rgba(59, 214, 113, 0.4)",
  },
  modeBannerMock: {
    backgroundColor: "rgba(255, 138, 0, 0.1)",
    borderColor: "rgba(255, 138, 0, 0.4)",
  },
  modeBannerLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  modeDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  modeTitle: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 13,
    color: adminColors.text,
  },
  modeSub: {
    fontFamily: "Poppins_400Regular",
    fontSize: 11.5,
    color: adminColors.muted,
    marginTop: -2,
  },
  resetPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "rgba(255, 209, 102, 0.16)",
    borderWidth: 1,
    borderColor: "rgba(255, 209, 102, 0.4)",
  },
  resetPillText: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 11,
    color: adminColors.gold,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 16,
  },
  statCard: {
    width: "48.4%",
    backgroundColor: adminColors.card,
    borderWidth: 1,
    borderColor: adminColors.border,
    borderRadius: 16,
    padding: 14,
  },
  statValue: {
    fontFamily: "Poppins_700Bold",
    fontSize: 22,
    color: adminColors.text,
    marginTop: 6,
  },
  statLabel: {
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: adminColors.muted,
    marginTop: -4,
  },
  tabWrap: {
    flexDirection: "row",
    backgroundColor: adminColors.bgElevated,
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    borderColor: adminColors.borderSoft,
    marginBottom: 12,
  },
  tabItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  tabItemActive: {
    backgroundColor: adminColors.action,
  },
  tabText: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 13,
    color: adminColors.muted,
  },
  tabTextActive: {
    color: adminColors.text,
  },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: adminColors.bgElevated,
    borderWidth: 1,
    borderColor: adminColors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontFamily: "Poppins_400Regular",
    fontSize: 13.5,
    color: adminColors.text,
    paddingVertical: 0,
  },
  filterBlock: {
    gap: 8,
  },
  filterScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  smallChip: {
    paddingVertical: 6,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(255, 107, 107, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(255, 107, 107, 0.45)",
    borderRadius: 14,
    padding: 12,
    marginTop: 14,
  },
  errorBannerText: {
    flex: 1,
    fontFamily: "Poppins_400Regular",
    fontSize: 12,
    color: adminColors.danger,
  },
  retryText: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 12,
    color: adminColors.text,
    textDecorationLine: "underline",
  },
  list: {
    marginTop: 16,
    gap: 12,
  },
  loadingWrap: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 48,
    gap: 10,
  },
  loadingText: {
    fontFamily: "Poppins_400Regular",
    fontSize: 13,
    color: adminColors.muted,
  },
  fab: {
    position: "absolute",
    right: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: adminColors.action,
    borderWidth: 1,
    borderColor: adminColors.primary,
    borderRadius: 999,
    paddingVertical: 13,
    paddingHorizontal: 18,
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  fabPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.97 }],
  },
  fabText: {
    fontFamily: "Poppins_600SemiBold",
    fontSize: 13.5,
    color: adminColors.text,
  },
});
