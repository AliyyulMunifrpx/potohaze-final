// Membaca isi folder Google Drive PUBLIK langsung dari browser klien. Backend tidak
// membaca isi folder dan tidak memverifikasi id foto, jadi daftar foto (id dan nama)
// harus diambil di sini.
//
// Butuh kunci API untuk browser: NEXT_PUBLIC_GOOGLE_DRIVE_API_KEY. Buat kunci terpisah
// dari kunci server, batasi ke "HTTP referrers" domain Anda dan hanya ke Google Drive
// API. Kunci ini terlihat di browser, jadi pembatasan itu yang melindunginya.

const FILES_URL = "https://www.googleapis.com/drive/v3/files";

// Server menolak id di luar pola ini, jadi foto yang idnya tidak cocok tidak ditampilkan
const FILE_ID = /^[A-Za-z0-9_-]{10,100}$/;

export const driveApiKey = () =>
  process.env.NEXT_PUBLIC_GOOGLE_DRIVE_API_KEY ?? "";

// Gambar mini untuk file publik, tanpa login. Google mengalihkan URL ini ke
// lh3.googleusercontent.com, jadi dipakai hanya sebagai cadangan thumbSrc.
export const thumbnailUrl = (fileId, width = 400) =>
  `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w${width}`;

// Utamakan thumbnailLink resmi dari API (langsung ke lh3, ukuran diganti).
// Kalau tidak ada, pakai URL lama. Catatan: thumbnailLink kedaluwarsa dalam
// beberapa jam, jadi ambil ulang daftar file kalau gambar mulai gagal dimuat.
export const thumbSrc = (file, width = 300) =>
  file.thumb
    ? file.thumb.replace(/=s\d+$/, `=w${width}`)
    : thumbnailUrl(file.id, width);

export function buildListUrl({ folderId, apiKey, pageToken }) {
  const params = new URLSearchParams({
    q: `'${folderId}' in parents and trashed = false and mimeType contains 'image/'`,
    fields: "nextPageToken,files(id,name,mimeType,thumbnailLink)",
    pageSize: "1000",
    orderBy: "name",
    key: apiKey,
  });
  if (pageToken) params.set("pageToken", pageToken);

  return `${FILES_URL}?${params}`;
}

// { id, name, thumb }. Server hanya menerima { id, name }, jadi JANGAN kirim objek
// ini apa adanya: buang field thumb sebelum disimpan atau dikirim ke server.
// Nama: 1-255 karakter tanpa karakter kontrol.
export function parseDriveFiles(json) {
  return (json?.files ?? [])
    .filter((file) => typeof file?.id === "string" && FILE_ID.test(file.id))
    .map((file) => ({
      id: file.id,
      name: String(file.name ?? "")
        .replace(/[\u0000-\u001f\u007f]/g, "")
        .trim()
        .slice(0, 255),
      thumb: typeof file.thumbnailLink === "string" ? file.thumbnailLink : null,
    }))
    .filter((file) => file.name !== "");
}

const errorMessage = (status) =>
  status === 403
    ? "Google Drive menolak permintaan (kunci API atau kuota). Hubungi fotografer."
    : status === 404
      ? "Folder tidak ditemukan atau tidak lagi publik."
      : "Foto tidak bisa dimuat dari Google Drive.";

// Semua halaman hasil, maksimal maxFiles. fetcher bisa diganti untuk pengujian.
export async function listDriveImages({
  folderId,
  apiKey,
  signal,
  maxFiles = 3000,
  fetcher = (...args) => fetch(...args),
}) {
  const files = [];
  let pageToken;

  do {
    const res = await fetcher(buildListUrl({ folderId, apiKey, pageToken }), {
      signal,
    });

    if (!res.ok) {
      const error = new Error(errorMessage(res.status));
      error.status = res.status;
      throw error;
    }

    const json = await res.json();
    files.push(...parseDriveFiles(json));
    pageToken = json.nextPageToken;
  } while (pageToken && files.length < maxFiles);

  return files.slice(0, maxFiles);
}
