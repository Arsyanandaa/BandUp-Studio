import { decode } from "base64-arraybuffer";
import { File } from "expo-file-system";
import { supabase } from "@/lib/supabase";

export async function uploadToBucket(
  bucket: string,
  path: string,
  uri: string,
  contentType: string
) {
  const base64 = await new File(uri).base64();
  const data = decode(base64);
  console.log("UPLOAD", path, "bytes:", data.byteLength);

  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, data, { contentType, upsert: true });
  if (error) throw error;

  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}