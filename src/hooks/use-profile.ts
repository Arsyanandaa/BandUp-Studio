import { useAuth } from "@/context/auth-context";
import { supabase } from "@/lib/supabase";
import { useCallback, useEffect, useState } from "react";

export type Profile = {
  id: string;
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
  const { session } = useAuth();
  const userId = session?.user.id;

  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!userId) {
      setProfile(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).single();

    if (error) {
      setError(error.message);
    } else {
      setProfile(data as Profile);
      setError(null);
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { profile, setProfile, loading, error, refresh };
}
