import { useAuth } from "@/context/auth-context";
import { useCallback, useState } from "react";

export type Profile = {
  id: number;
  display_name: string | null;
  username: string | null;
  target_band: string | null;
  bio: string | null;
  avatar_url: string | null;
  location_city: string | null;
  banner_url: string | null;
  banner_type: "image" | "video" | null;
};

export function useProfile() {
  const { user, loading, refreshUser } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setError(null);
      setRefreshing(true);
      await refreshUser();
    } catch (e: any) {
      setError(e?.message ?? "Gagal memuat profil");
    } finally {
      setRefreshing(false);
    }
  }, [refreshUser]);

  const profile: Profile | null = user
    ? {
        id: user.id,
        display_name: user.name || null,
        username: user.email ? user.email.split("@")[0] : null,
        target_band: user.target_band != null ? String(user.target_band) : null,
        bio: null,
        avatar_url: user.avatar_url,
        location_city: null,
        banner_url: user.banner_url,
        banner_type: user.banner_url ? "image" : null
      }
    : null;

  return { profile, loading, error, refreshing, refresh };
}
