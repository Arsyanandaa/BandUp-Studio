import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import { supabase } from "@/lib/supabase";
import {
  type AdminDataMode,
  type Difficulty,
  type Lesson,
  type LessonInput,
  type LessonStatus,
  type OptionKey,
  type Question,
  type QuestionInput,
  type SkillCategory,
} from "@/types/admin";
import { INITIAL_MOCK_LESSONS, INITIAL_MOCK_QUESTIONS } from "./adminMockData";

/**
 * Kontrak endpoint Laravel (Skalo) yang diharapkan:
 *   GET    {API_URL}/lessons
 *   GET    {API_URL}/lessons/:id
 *   POST   {API_URL}/lessons
 *   PUT    {API_URL}/lessons/:id
 *   DELETE {API_URL}/lessons/:id
 *
 *   GET    {API_URL}/questions?lesson_id=...
 *   GET    {API_URL}/questions/:id
 *   POST   {API_URL}/questions
 *   PUT    {API_URL}/questions/:id
 *   DELETE {API_URL}/questions/:id
 *
 * Untuk mengaktifkan mode API live, isi di `.env`:
 *   EXPO_PUBLIC_API_URL=https://domain-laravel-kamu.tld/api
 */

const RAW_API_URL = (process.env.EXPO_PUBLIC_API_URL ?? "").trim().replace(/\/+$/, "");
const REQUEST_TIMEOUT_MS = 12_000;
const JWT_STORAGE_KEY = "admin_jwt_token";

let runtimeToken: string | null = null;
let mockLessons: Lesson[] = INITIAL_MOCK_LESSONS.map((l) => ({ ...l }));
let mockQuestions: Question[] = INITIAL_MOCK_QUESTIONS.map((q) => ({
  ...q,
  options: { ...q.options },
}));
let forcedMock = false;

export function getAdminApiBaseUrl(): string {
  return RAW_API_URL;
}

export function getAdminMode(): AdminDataMode {
  if (!RAW_API_URL || forcedMock) return "mock";
  return "api";
}

export function isApiConfigured(): boolean {
  return RAW_API_URL.length > 0;
}

export function setForceMockMode(value: boolean) {
  forcedMock = value;
}

export async function setAdminJwtToken(token: string | null) {
  runtimeToken = token;
  if (Platform.OS === "web") return;
  if (token) {
    await SecureStore.setItemAsync(JWT_STORAGE_KEY, token);
  } else {
    await SecureStore.deleteItemAsync(JWT_STORAGE_KEY);
  }
}

async function resolveBearerToken(): Promise<string | null> {
  if (runtimeToken) return runtimeToken;

  if (Platform.OS !== "web") {
    try {
      const stored = await SecureStore.getItemAsync(JWT_STORAGE_KEY);
      if (stored) {
        runtimeToken = stored;
        return stored;
      }
    } catch {
      // Abaikan error SecureStore saat belum ada token
    }
  }

  try {
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

function delay(ms = 220) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function uid(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await resolveBearerToken();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const res = await fetch(`${RAW_API_URL}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers ?? {}),
      },
    });

    const text = await res.text();
    let json: any = null;
    if (text) {
      try {
        json = JSON.parse(text);
      } catch {
        json = null;
      }
    }

    if (!res.ok) {
      if (res.status === 401) {
        throw new Error("Sesi tidak valid atau belum login (401). Pastikan JWT Laravel aktif.");
      }
      if (res.status === 403) {
        throw new Error("Akses ditolak (403). Akun ini tidak memiliki role admin.");
      }
      if (res.status === 422 && json?.errors) {
        const firstField = Object.keys(json.errors)[0];
        const firstMsg = json.errors[firstField]?.[0];
        if (firstMsg) throw new Error(`Validasi gagal: ${firstMsg}`);
      }
      throw new Error(json?.message ?? `Request gagal (${res.status}).`);
    }

    return (json?.data ?? json) as T;
  } catch (e: any) {
    if (e?.name === "AbortError") {
      throw new Error("Koneksi ke server melebihi batas waktu (timeout).");
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

/* ---------- Mapper API Laravel <-> Frontend ---------- */

function mapCategory(value: unknown): SkillCategory {
  const v = String(value ?? "reading").toLowerCase();
  if (v === "listening" || v === "writing" || v === "speaking") return v;
  return "reading";
}

function mapStatus(value: unknown): LessonStatus {
  const v = String(value ?? "draft").toLowerCase();
  if (v === "published" || v === "active" || v === "1" || v === "true") return "published";
  return "draft";
}

function mapDifficulty(value: unknown): Difficulty {
  const v = String(value ?? "medium").toLowerCase();
  if (v === "easy" || v === "hard") return v;
  return "medium";
}

function mapOptionKey(value: unknown): OptionKey {
  const v = String(value ?? "A").toUpperCase();
  if (v === "B" || v === "C" || v === "D") return v;
  return "A";
}

function mapLesson(raw: any): Lesson {
  return {
    id: String(raw.id),
    title: String(raw.title ?? ""),
    category: mapCategory(raw.category ?? raw.skill),
    targetBand: String(raw.target_band ?? raw.targetBand ?? "6.5"),
    durationMinutes: Number(raw.duration_minutes ?? raw.durationMinutes ?? 10),
    orderIndex: Number(raw.order_index ?? raw.orderIndex ?? raw.order ?? 1),
    status: mapStatus(raw.status ?? raw.is_published),
    description: String(raw.description ?? ""),
    questionsCount: raw.questions_count != null ? Number(raw.questions_count) : raw.questionsCount,
    updatedAt: String(raw.updated_at ?? raw.updatedAt ?? new Date().toISOString()),
  };
}

function toLessonPayload(input: LessonInput) {
  return {
    title: input.title,
    category: input.category,
    target_band: input.targetBand,
    duration_minutes: input.durationMinutes,
    order_index: input.orderIndex,
    status: input.status,
    description: input.description,
  };
}

function mapQuestion(raw: any): Question {
  const opts = raw.options ?? {};
  return {
    id: String(raw.id),
    lessonId: String(raw.lesson_id ?? raw.lessonId ?? ""),
    prompt: String(raw.prompt ?? raw.question ?? raw.text ?? ""),
    passage: String(raw.passage ?? raw.context ?? ""),
    options: {
      A: String(opts.A ?? opts.a ?? raw.option_a ?? ""),
      B: String(opts.B ?? opts.b ?? raw.option_b ?? ""),
      C: String(opts.C ?? opts.c ?? raw.option_c ?? ""),
      D: String(opts.D ?? opts.d ?? raw.option_d ?? ""),
    },
    correctOption: mapOptionKey(raw.correct_option ?? raw.correctOption ?? raw.answer),
    explanation: String(raw.explanation ?? ""),
    difficulty: mapDifficulty(raw.difficulty),
    orderIndex: Number(raw.order_index ?? raw.orderIndex ?? raw.order ?? 1),
    updatedAt: String(raw.updated_at ?? raw.updatedAt ?? new Date().toISOString()),
  };
}

function toQuestionPayload(input: QuestionInput) {
  return {
    lesson_id: input.lessonId,
    prompt: input.prompt,
    passage: input.passage,
    options: input.options,
    option_a: input.options.A,
    option_b: input.options.B,
    option_c: input.options.C,
    option_d: input.options.D,
    correct_option: input.correctOption,
    explanation: input.explanation,
    difficulty: input.difficulty,
    order_index: input.orderIndex,
  };
}

function attachQuestionCounts(lessons: Lesson[], questions: Question[]): Lesson[] {
  const counts = new Map<string, number>();
  for (const q of questions) {
    counts.set(q.lessonId, (counts.get(q.lessonId) ?? 0) + 1);
  }
  return lessons.map((l) => ({
    ...l,
    questionsCount: l.questionsCount ?? counts.get(l.id) ?? 0,
  }));
}

/* ---------- Helper Reset Dummy ---------- */

export function resetMockAdminData() {
  mockLessons = INITIAL_MOCK_LESSONS.map((l) => ({ ...l }));
  mockQuestions = INITIAL_MOCK_QUESTIONS.map((q) => ({
    ...q,
    options: { ...q.options },
  }));
}

/* ---------- CRUD Lessons ---------- */

export async function listLessons(): Promise<Lesson[]> {
  if (getAdminMode() === "api") {
    const data = await apiRequest<any[]>("/lessons");
    const items = Array.isArray(data) ? data.map(mapLesson) : [];
    return items.sort((a, b) => a.category.localeCompare(b.category) || a.orderIndex - b.orderIndex);
  }

  await delay(180);
  const withCounts = attachQuestionCounts(mockLessons, mockQuestions);
  return withCounts
    .map((l) => ({ ...l, questionsCount: mockQuestions.filter((q) => q.lessonId === l.id).length }))
    .sort((a, b) => a.category.localeCompare(b.category) || a.orderIndex - b.orderIndex);
}

export async function getLessonById(id: string): Promise<Lesson | null> {
  if (getAdminMode() === "api") {
    const data = await apiRequest<any>(`/lessons/${id}`);
    return data ? mapLesson(data) : null;
  }

  await delay(120);
  const found = mockLessons.find((l) => l.id === id);
  if (!found) return null;
  return {
    ...found,
    questionsCount: mockQuestions.filter((q) => q.lessonId === found.id).length,
  };
}

export async function createLesson(input: LessonInput): Promise<Lesson> {
  if (getAdminMode() === "api") {
    const data = await apiRequest<any>("/lessons", {
      method: "POST",
      body: JSON.stringify(toLessonPayload(input)),
    });
    return mapLesson(data);
  }

  await delay(220);
  const created: Lesson = {
    ...input,
    id: uid("les"),
    questionsCount: 0,
    updatedAt: new Date().toISOString(),
  };
  mockLessons = [created, ...mockLessons];
  return created;
}

export async function updateLesson(id: string, input: LessonInput): Promise<Lesson> {
  if (getAdminMode() === "api") {
    const data = await apiRequest<any>(`/lessons/${id}`, {
      method: "PUT",
      body: JSON.stringify(toLessonPayload(input)),
    });
    return mapLesson(data);
  }

  await delay(220);
  const idx = mockLessons.findIndex((l) => l.id === id);
  if (idx === -1) throw new Error("Lesson tidak ditemukan.");
  const updated: Lesson = {
    ...mockLessons[idx],
    ...input,
    updatedAt: new Date().toISOString(),
  };
  mockLessons[idx] = updated;
  return {
    ...updated,
    questionsCount: mockQuestions.filter((q) => q.lessonId === updated.id).length,
  };
}

export async function deleteLesson(id: string): Promise<void> {
  if (getAdminMode() === "api") {
    await apiRequest<void>(`/lessons/${id}`, { method: "DELETE" });
    return;
  }

  await delay(200);
  mockLessons = mockLessons.filter((l) => l.id !== id);
  mockQuestions = mockQuestions.filter((q) => q.lessonId !== id);
}

/* ---------- CRUD Questions ---------- */

export async function listQuestions(lessonId?: string): Promise<Question[]> {
  if (getAdminMode() === "api") {
    const qs = lessonId ? `?lesson_id=${encodeURIComponent(lessonId)}` : "";
    const data = await apiRequest<any[]>(`/questions${qs}`);
    const items = Array.isArray(data) ? data.map(mapQuestion) : [];
    return items.sort((a, b) => a.orderIndex - b.orderIndex);
  }

  await delay(180);
  const filtered = lessonId ? mockQuestions.filter((q) => q.lessonId === lessonId) : mockQuestions;
  return filtered
    .map((q) => ({ ...q, options: { ...q.options } }))
    .sort((a, b) => a.orderIndex - b.orderIndex);
}

export async function getQuestionById(id: string): Promise<Question | null> {
  if (getAdminMode() === "api") {
    const data = await apiRequest<any>(`/questions/${id}`);
    return data ? mapQuestion(data) : null;
  }

  await delay(120);
  const found = mockQuestions.find((q) => q.id === id);
  return found ? { ...found, options: { ...found.options } } : null;
}

export async function createQuestion(input: QuestionInput): Promise<Question> {
  if (getAdminMode() === "api") {
    const data = await apiRequest<any>("/questions", {
      method: "POST",
      body: JSON.stringify(toQuestionPayload(input)),
    });
    return mapQuestion(data);
  }

  await delay(220);
  const created: Question = {
    ...input,
    options: { ...input.options },
    id: uid("q"),
    updatedAt: new Date().toISOString(),
  };
  mockQuestions = [created, ...mockQuestions];
  return created;
}

export async function updateQuestion(id: string, input: QuestionInput): Promise<Question> {
  if (getAdminMode() === "api") {
    const data = await apiRequest<any>(`/questions/${id}`, {
      method: "PUT",
      body: JSON.stringify(toQuestionPayload(input)),
    });
    return mapQuestion(data);
  }

  await delay(220);
  const idx = mockQuestions.findIndex((q) => q.id === id);
  if (idx === -1) throw new Error("Soal tidak ditemukan.");
  const updated: Question = {
    ...mockQuestions[idx],
    ...input,
    options: { ...input.options },
    updatedAt: new Date().toISOString(),
  };
  mockQuestions[idx] = updated;
  return updated;
}

export async function deleteQuestion(id: string): Promise<void> {
  if (getAdminMode() === "api") {
    await apiRequest<void>(`/questions/${id}`, { method: "DELETE" });
    return;
  }

  await delay(200);
  mockQuestions = mockQuestions.filter((q) => q.id !== id);
}
