import { supabase } from "@/lib/supabase";
import { uploadToBucket } from "@/lib/upload";

export async function saveAvatar(userId: string, uri: string) {
  const url = await uploadToBucket(
    "avatars",
    `${userId}/avatar-${Date.now()}.jpg`,
    uri,
    "image/jpeg"
  );

  const { data, error } = await supabase
    .from("profiles")
    .update({ avatar_url: url })
    .eq("id", userId)
    .select("id, avatar_url");

  if (error) throw error;
  if (!data || data.length === 0) {
    throw new Error("Baris profil tidak ketemu / tidak boleh di-update.");
  }

  return url;
}