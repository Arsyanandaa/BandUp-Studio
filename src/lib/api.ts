import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import { File } from "expo-file-system";
import { fetch as expoFetch } from "expo/fetch";
import { Platform } from "react-native";

export type UserRole = "user" | "admin";

export type ApiUser = {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  mascot: string | null;
  target_band: number | null;
  daily_minutes: number | null;
  avatar_url: string | null;
  banner_url: string | null;
  xp: number;
  streak: number;
  last_active_date: string | null;
};

export type ApiOption = {
  id: number;
  text: string;
  is_correct: boolean;
};

export type ApiQuestion = {
  id: number;
  lesson_id: number;
  passage: string | null;
  audio_url: string | null;
  prompt: string;
  options: ApiOption[];
};

export type ApiLessonSummary = {
  id: number;
  title: string;
  skill: string;
  level: number;
  questions_count?: number;
};

export type ApiLessonDetail = {
  id: number;
  title: string;
  skill: string;
  level: number;
  questions: ApiQuestion[];
};

export type ApiAttempt = {
  id: number;
  lesson_id: number;
  score: number;
  duration_seconds: number;
  created_at: string;
};

export type AttemptResult = {
  attempt: ApiAttempt;
  xp_gained: number;
  user: ApiUser;
};

export type SyncGuestInput = {
  mascot?: string | null;
  target_band?: number | null;
  daily_minutes?: number | null;
  xp?: number;
  streak?: number;
  last_active_date?: string | null;
  attempts?: Array<{
    lesson_id: number;
    score: number;
    duration_seconds?: number;
    created_at?: string;
  }>;
};

export type SyncGuestResult = {
  user: ApiUser;
  synced_attempts: number;
};

export type UpdateProfileInput = {
  name?: string;
  mascot?: string | null;
  target_band?: number;
  daily_minutes?: number;
};

export type QuestionInput = {
  lesson_id: number;
  passage?: string | null;
  audio_url?: string | null;
  prompt: string;
  options: Array<{ text: string; is_correct?: boolean }>;
};

export class ApiError extends Error {
  status: number;
  errors: Record<string, string[]>;

  constructor(status: number, message: string, errors: Record<string, string[]> = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

function resolveBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }

  const hostUri = Constants.expoConfig?.hostUri;
  const host = hostUri?.split(":")[0];
  if (host && host !== "localhost" && host !== "127.0.0.1") {
    return `http://${host}:8000`;
  }

  return Platform.OS === "android" ? "http://10.0.2.2:8000" : "http://localhost:8000";
}

export const API_BASE_URL = resolveBaseUrl();

export const TOKEN_STORAGE_KEY = "bandup_token";
let cachedToken: string | null | undefined;

export async function loadStoredToken(): Promise<string | null> {
  if (cachedToken === undefined) {
    cachedToken = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
  }
  return cachedToken;
}

export async function persistToken(token: string): Promise<void> {
  cachedToken = token;
  await AsyncStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export async function clearStoredToken(): Promise<void> {
  cachedToken = null;
  await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
}

function normalizeUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
      const base = new URL(API_BASE_URL);
      return `${base.protocol}//${base.host}${parsed.pathname}${parsed.search}`;
    }
  } catch {
    return url;
  }
  return url;
}

function normalizeUser(user: ApiUser): ApiUser {
  return {
    ...user,
    avatar_url: normalizeUrl(user.avatar_url),
    banner_url: normalizeUrl(user.banner_url),
  };
}

type RequestOptions = {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
};

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const token = await loadStoredToken();
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(options.headers ?? {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  let body: RequestInit["body"];

  if (options.body !== undefined && options.body !== null) {
    if (isFormData) {
      body = options.body as FormData;
    } else if (typeof options.body === "string") {
      headers["Content-Type"] ??= "application/json";
      body = options.body;
    } else {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(options.body);
    }
  }

  let response: Response;
  try {
    const send = (isFormData && Platform.OS !== "web" ? expoFetch : fetch) as typeof fetch;
    response = await send(`${API_BASE_URL}${path}`, {
      method: options.method ?? "GET",
      headers,
      body,
    });
  } catch (error) {
    console.log("Request gagal:", path, error);
    throw new ApiError(0, `Tidak bisa terhubung ke server (${API_BASE_URL}). Pastikan backend berjalan dan perangkat satu jaringan.`);
  }

  const raw = await response.text();
  let data: any = null;
  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch {
      data = raw;
    }
  }

  if (!response.ok) {
    const message = typeof data?.message === "string" ? data.message : `Request gagal (${response.status})`;
    const errors = data?.errors && typeof data.errors === "object" ? data.errors : {};
    throw new ApiError(response.status, message, errors);
  }

  return data as T;
}

export async function registerAccount(input: { name: string; email: string; password: string }): Promise<{ token: string; user: ApiUser }> {
  const data = await request<{ token: string; user: ApiUser }>("/api/auth/register", {
    method: "POST",
    body: input,
  });

  return { token: data.token, user: normalizeUser(data.user) };
}

export async function loginAccount(email: string, password: string): Promise<{ token: string; user: ApiUser }> {
  const data = await request<{ token: string; user: ApiUser }>("/api/auth/login", {
    method: "POST",
    body: { email, password },
  });

  return { token: data.token, user: normalizeUser(data.user) };
}

export async function logoutAccount(): Promise<void> {
  await request<{ message: string }>("/api/auth/logout", { method: "POST" });
}

export async function getMe(): Promise<ApiUser> {
  return normalizeUser(await request<ApiUser>("/api/me"));
}

export async function updateMe(input: UpdateProfileInput): Promise<ApiUser> {
  return normalizeUser(
    await request<ApiUser>("/api/me", {
      method: "PUT",
      body: input,
    }),
  );
}

export async function uploadAvatar(uri: string): Promise<{ avatar_url: string; user: ApiUser }> {
  const cleanUri = uri.split("?")[0];
  const rawName = cleanUri.split("/").pop() || `avatar-${Date.now()}.jpg`;
  const fileName = rawName.includes(".") ? rawName : `${rawName}.jpg`;

  const form = new FormData();
  if (Platform.OS === "web") {
    const blob = await (await fetch(uri)).blob();
    form.append("avatar", blob, fileName);
  } else {
    form.append("avatar", new File(uri) as unknown as Blob);
  }

  const data = await request<{ avatar_url: string; user: ApiUser }>("/api/me/avatar", {
    method: "POST",
    body: form,
  });

  return {
    avatar_url: normalizeUrl(data.avatar_url) ?? data.avatar_url,
    user: normalizeUser(data.user),
  };
}

export async function uploadBanner(uri: string): Promise<{ banner_url: string; user: ApiUser }> {
  const fileName = uri.split("?")[0].split("/").pop() || "banner.jpg";

  const form = new FormData();
  if (Platform.OS === "web") {
    const blob = await (await fetch(uri)).blob();
    form.append("banner", blob, fileName);
  } else {
    form.append("banner", new File(uri) as unknown as Blob);
  }

  const data = await request<{ banner_url: string; user: ApiUser }>("/api/me/banner", {
    method: "POST",
    body: form,
  });

  return {
    banner_url: normalizeUrl(data.banner_url) ?? data.banner_url,
    user: normalizeUser(data.user),
  };
}

export function getLessons(): Promise<ApiLessonSummary[]> {
  return request<ApiLessonSummary[]>("/api/lessons");
}

export function getLesson(id: number): Promise<ApiLessonDetail> {
  return request<ApiLessonDetail>(`/api/lessons/${id}`);
}

export async function submitAttempt(input: { lesson_id: number; score: number; duration_seconds: number }): Promise<AttemptResult> {
  const data = await request<AttemptResult>("/api/attempts", {
    method: "POST",
    body: input,
  });

  return { ...data, user: normalizeUser(data.user) };
}

export async function syncGuest(input: SyncGuestInput): Promise<SyncGuestResult> {
  const data = await request<SyncGuestResult>("/api/sync-guest", {
    method: "POST",
    body: input,
  });

  return { ...data, user: normalizeUser(data.user) };
}

export function createQuestion(input: QuestionInput): Promise<ApiQuestion> {
  return request<ApiQuestion>("/api/admin/questions", {
    method: "POST",
    body: input,
  });
}

export function updateQuestion(id: number, input: Partial<QuestionInput>): Promise<ApiQuestion> {
  return request<ApiQuestion>(`/api/admin/questions/${id}`, {
    method: "PUT",
    body: input,
  });
}

export function deleteQuestion(id: number): Promise<{ message: string }> {
  return request<{ message: string }>(`/api/admin/questions/${id}`, {
    method: "DELETE",
  });
}

// ---------- Friends ----------

export type FriendProfile = {
  id: number;
  name: string;
  avatar_url: string | null;
  mascot: string | null;
};

export type FriendRelation = "none" | "sent" | "received" | "friends";

export type UserSearchResult = FriendProfile & {
  email_masked: string;
  relation: FriendRelation;
};

export type ChatMessage = {
  id: number;
  sender_id: number;
  receiver_id: number;
  body: string;
  created_at: string;
};

export type Friend = FriendProfile & {
  unread_count: number;
  last_message: ChatMessage | null;
};

export type FriendRequest = {
  id: number;
  user: FriendProfile;
};

const withAvatar = <T extends FriendProfile>(profile: T): T => ({
  ...profile,
  avatar_url: normalizeUrl(profile.avatar_url),
});

export async function searchUsers(query: string): Promise<UserSearchResult[]> {
  const data = await request<UserSearchResult[]>(`/api/users/search?q=${encodeURIComponent(query)}`);
  return data.map(withAvatar);
}

export async function getFriends(): Promise<Friend[]> {
  return (await request<Friend[]>("/api/friends")).map(withAvatar);
}

export async function getFriendRequests(): Promise<FriendRequest[]> {
  const data = await request<FriendRequest[]>("/api/friends/requests");
  return data.map((item) => ({ ...item, user: withAvatar(item.user) }));
}

export function sendFriendRequest(userId: number): Promise<{ status: "pending" | "accepted" }> {
  return request("/api/friends/requests", { method: "POST", body: { user_id: userId } });
}

export function acceptFriendRequest(id: number): Promise<{ status: string }> {
  return request(`/api/friends/requests/${id}/accept`, { method: "POST" });
}

export function rejectFriendRequest(id: number): Promise<{ message: string }> {
  return request(`/api/friends/requests/${id}`, { method: "DELETE" });
}

export function getMessages(userId: number, afterId = 0): Promise<ChatMessage[]> {
  return request<ChatMessage[]>(`/api/friends/${userId}/messages?after_id=${afterId}`);
}

export function sendMessage(userId: number, body: string): Promise<ChatMessage> {
  return request<ChatMessage>(`/api/friends/${userId}/messages`, { method: "POST", body: { body } });
}

export type FriendUpdates = {
  requests: FriendRequest[];
  friends: Array<{ id: number; name: string }>;
  unread: Array<ChatMessage & { sender_name: string }>;
};

export function getFriendUpdates(): Promise<FriendUpdates> {
  return request<FriendUpdates>("/api/friends/updates");
}
