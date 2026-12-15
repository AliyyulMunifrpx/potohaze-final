import { prisma } from "./database.js";
import { TYPE_VALUES, MAX_TITLE, MAX_BODY, BATCH_SIZE } from "../config/notification.js";

// ---------------------------------------------------------------------------
// Satu-satunya pintu untuk membuat notifikasi. Dipanggil di tempat kejadian (service, webhook, penjadwal);
// TIDAK ada socket / kode notifikasi di endpoint lain.
//
//   await notify({ user_id, type, title, body, data, dedupe_key });
//
// Idempoten: (user_id, dedupe_key) yang sama hanya jadi satu notifikasi, sehingga aman dipanggil ulang
// (webhook diulang, penjadwal jalan dua kali). Kalau nanti mau real-time (Socket.io), cukup menambahkan
// pemancar event di sini, tabel dan endpoint tidak berubah.
// ---------------------------------------------------------------------------

const clip = (s, n) => {
  const v = String(s ?? "").trim();
  return v.length > n ? `${v.slice(0, n - 1)}…` : v;
};

function build(n, now) {
  if (!n?.user_id) throw new Error("notify: user_id wajib");
  if (!TYPE_VALUES.has(n.type)) throw new Error(`notify: tipe tidak dikenal "${n.type}"`);
  if (!n.dedupe_key) throw new Error("notify: dedupe_key wajib");
  const title = clip(n.title, MAX_TITLE);
  const body = clip(n.body, MAX_BODY);
  if (!title) throw new Error("notify: title wajib");
  return {
    user_id: n.user_id,
    type: n.type,
    title,
    body,
    data: n.data ?? {},
    dedupe_key: String(n.dedupe_key).slice(0, 200),
    created_at: now,
  };
}

/** Banyak sekaligus (penjadwal). Return jumlah yang benar-benar baru dibuat. */
export async function notifyMany(items, { db = prisma, now = new Date() } = {}) {
  const rows = items.map((n) => build(n, now));
  let created = 0;
  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const res = await db.notification.createMany({ data: rows.slice(i, i + BATCH_SIZE), skipDuplicates: true });
    created += res.count;
  }
  return created;
}

/** Satu notifikasi; return true kalau baru dibuat, false kalau kejadian yang sama sudah pernah dicatat. */
export async function notify(n, opts) {
  return (await notifyMany([n], opts)) === 1;
}

/**
 * Seperti notify(), tapi kalau dedupe_key yang sama sudah ada, notifikasinya DIPERBARUI dan muncul lagi sebagai
 * belum dibaca di urutan teratas (isi, waktu, dan status dibaca diperbarui). Untuk kejadian yang berulang pada
 * hal yang sama, mis. klien mengubah pilihan fotonya: tetap satu notifikasi per booking, bukan satu per simpan.
 */
export async function notifyRefresh(n, { db = prisma, now = new Date() } = {}) {
  const r = build(n, now);
  await db.notification.upsert({
    where: { user_id_dedupe_key: { user_id: r.user_id, dedupe_key: r.dedupe_key } },
    create: r,
    update: { title: r.title, body: r.body, data: r.data, read_at: null, created_at: now },
  });
}

// Untuk dipanggil dari alur yang TIDAK boleh gagal gara-gara notifikasi (pembayaran, pilihan foto klien):
// kesalahan hanya dicatat. Jangan dipakai di dalam transaksi database (kesalahan SQL membatalkan transaksinya).
export async function safely(fn) {
  try {
    return await fn();
  } catch (e) {
    console.error("[notification] gagal membuat notifikasi:", e?.message);
    return null;
  }
}
