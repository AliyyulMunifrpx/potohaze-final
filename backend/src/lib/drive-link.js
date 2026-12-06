import { ResponseError } from "../error/response-error.js";
import { DRIVE_CHECK_TIMEOUT_MS } from "../config/gallery.js";

const ID = "([A-Za-z0-9_-]{10,100})";
const FOLDER_PATH = new RegExp(`^/drive/(?:u/\\d+/|mobile/)?folders/${ID}/?$`);
const ID_QUERY = /^[A-Za-z0-9_-]{10,100}$/;

// Link folder Drive -> id folder, atau null kalau bukan link folder Drive.
// Dikenali:
//   https://drive.google.com/drive/folders/<id>?usp=sharing
//   https://drive.google.com/drive/u/0/folders/<id>
//   https://drive.google.com/folderview?id=<id>
//   https://drive.google.com/open?id=<id>   (kalau ternyata file, ditolak saat pengecekan)
export function parseDriveFolderId(raw) {
  let u;
  try {
    u = new URL(String(raw).trim());
  } catch {
    return null;
  }
  if (!["https:", "http:"].includes(u.protocol) || u.hostname !== "drive.google.com") return null;

  const m = u.pathname.match(FOLDER_PATH);
  if (m) return m[1];

  if (u.pathname === "/folderview" || u.pathname === "/open") {
    const id = u.searchParams.get("id");
    if (id && ID_QUERY.test(id)) return id;
  }
  return null;
}

const FOLDER_MIME = "application/vnd.google-apps.folder";

// Alasan 403 dari Drive yang artinya "folder ini nggak bisa dilihat orang luar".
// Alasan lain (kuota, API key salah / belum diaktifkan, dst) = masalah di sisi kita, bukan salah user.
const NOT_PUBLIC_REASONS = new Set(["forbidden", "insufficientFilePermissions", "notFound", "fileNotFound"]);

// Memastikan folder bisa dilihat siapa saja yang punya link ("Anyone with the link"):
// diminta ke Drive API TANPA login (hanya API key), jadi hanya berhasil kalau folder memang publik.
// Folder pribadi / dibatasi menjawab 404.
//
// Env: GOOGLE_DRIVE_API_KEY (wajib). GALLERY_SKIP_DRIVE_CHECK=true melewati pengecekan (dev / tes).
export async function assertPublicDriveFolder(folderId) {
  if (process.env.GALLERY_SKIP_DRIVE_CHECK === "true") return;

  const key = process.env.GOOGLE_DRIVE_API_KEY;
  if (!key) throw new ResponseError(500, "DRIVE_API_KEY_MISSING");

  const url = new URL(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(folderId)}`);
  url.searchParams.set("fields", "id,mimeType");
  url.searchParams.set("supportsAllDrives", "true");
  url.searchParams.set("key", key);

  let res;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(DRIVE_CHECK_TIMEOUT_MS) });
  } catch {
    throw new ResponseError(502, "DRIVE_CHECK_FAILED"); // timeout / jaringan
  }

  if (res.status === 200) {
    const body = await res.json().catch(() => null);
    if (body?.mimeType !== FOLDER_MIME) throw new ResponseError(400, "DRIVE_LINK_NOT_FOLDER");
    return;
  }

  if (res.status === 404) throw new ResponseError(400, "DRIVE_LINK_NOT_PUBLIC");

  const body = await res.json().catch(() => null);
  const reason = body?.error?.errors?.[0]?.reason ?? body?.error?.status;
  if (res.status === 403 && NOT_PUBLIC_REASONS.has(reason)) {
    throw new ResponseError(400, "DRIVE_LINK_NOT_PUBLIC");
  }

  // 5xx, kuota habis, API key salah / belum diaktifkan: jangan salahkan user
  console.error("[drive-check] status", res.status, reason ?? "");
  throw new ResponseError(502, "DRIVE_CHECK_FAILED");
}
