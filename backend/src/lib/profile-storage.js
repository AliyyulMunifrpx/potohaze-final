import { supabase } from "../application/supabase.js";
import { ResponseError } from "../error/response-error.js";
import { PROFILE_BUCKET } from "../config/profile.js";

// Bucket untuk gambar profil user (foto profil, logo bisnis). Pola sama dengan compro-storage.js.
const bucket = () => supabase.storage.from(PROFILE_BUCKET);

export async function uploadObject(path, buffer, contentType) {
  const { error } = await bucket().upload(path, buffer, {
    contentType,
    upsert: false,
    cacheControl: "31536000", // nama file unik (uuid), aman di-cache lama
  });
  if (error) throw new ResponseError(502, "STORAGE_ERROR");
}

export async function removeObject(path) {
  const { error } = await bucket().remove([path]);
  if (error) throw new ResponseError(502, "STORAGE_ERROR");
}

export function publicUrl(path) {
  return bucket().getPublicUrl(path).data.publicUrl;
}
