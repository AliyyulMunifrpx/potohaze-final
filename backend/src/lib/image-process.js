import sharp from "sharp";
import { IMAGE_PROFILES, MAX_INPUT_PIXELS } from "../config/image.js";
import { sniffImage } from "./image-type.js";

// npm i sharp
// Pengganti `sniffImage(file.buffer)` di service upload:
//   const img = await processImage(file.buffer, "avatar");
//   if (!img) throw new ResponseError(400, "AVATAR_INVALID_TYPE", { allowed: ALLOWED_IMAGE_TYPES });
//   ... uploadObject(path, img.buffer, img.type); simpan img.size (ukuran SETELAH dikompres)
//
// - Tipe asli tetap diperiksa dari isi file (JPEG / PNG / WebP saja), baru kemudian didekode.
// - Dikecilkan ke dalam kotak max x max (tanpa crop, tanpa diperbesar), diputar sesuai EXIF, lalu jadi WebP.
// - Semua metadata (EXIF termasuk lokasi GPS kamera / HP) dibuang: sharp tidak menyalinnya ke hasil.
// - WebP animasi hanya diambil frame pertamanya. Transparansi (PNG / WebP) dipertahankan.
// Mengembalikan null kalau bukan JPEG / PNG / WebP, atau file rusak / terlalu besar pikselnya.
export async function processImage(buffer, profile) {
  const cfg = IMAGE_PROFILES[profile];
  if (!cfg) throw new Error(`unknown image profile: ${profile}`); // salah kode, bukan salah user
  if (!sniffImage(buffer)) return null;

  try {
    const { data, info } = await sharp(buffer, { limitInputPixels: MAX_INPUT_PIXELS, failOn: "error" })
      .rotate()
      .resize({ width: cfg.max, height: cfg.max, fit: "inside", withoutEnlargement: true })
      .webp({ quality: cfg.quality })
      .toBuffer({ resolveWithObject: true });
    return { buffer: data, type: "image/webp", ext: "webp", size: data.length, width: info.width, height: info.height };
  } catch {
    return null;
  }
}
