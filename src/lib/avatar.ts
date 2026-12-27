import { uploadAvatar } from "@/lib/api";

export async function saveAvatar(uri: string) {
  const result = await uploadAvatar(uri);
  return result.avatar_url;
}
