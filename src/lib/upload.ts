import { decode } from "base64-arraybuffer";
import * as FileSystem from "expo-file-system/legacy";
import { supabase } from "@/lib/supabase";

async function readFile(uri: string): Promise<ArrayBuffer> {
  // Cara 1: expo-file-system (andal untuk file dari image picker & kamera)
  try {
    const base64 = await FileSystem.readAsStringAsync(uri, {
      encoding: FileSystem.EncodingType.Base64,
    });
    const data = decode(base64);
    if (data.byteLength > 0) return data;
  } catch {
    // lanjut ke cara 2
  }

  // Cara 2: fetch (andal untuk file dari document picker di Expo Go)
  const res = await fetch(uri);
  const data = await res.arrayBuffer();
  if (data.byteLength === 0) {
    throw new Error("File kosong / gagal dibaca.");
  }
  return data;
}

export async function uploadToBucket(
  bucket: string,
  path: string,
  uri: string,
  contentType: string
) {
  const data = await readFile(uri);

  const { error } = await supabase.storage
    .from(bucket)
    .upload(path, data, { contentType, upsert: true });
  if (error) throw error;

  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}