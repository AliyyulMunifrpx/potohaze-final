export const KIND_LABELS = {
  DP_REQUEST: "Minta DP",
  FOLLOW_UP: "Follow up",
  PAYMENT_REMINDER: "Pengingat Pembayaran",
  SESSION_REMINDER: "Pengingat Sesi",
  SEND_INVOICE: "Kirim Nota",
  SEND_GALLERY: "Kirim Gallery",
  THANK_YOU: "Terima Kasih",
  GENERAL: "Umum",
};

export const kindLabel = (kind) => KIND_LABELS[kind] ?? kind;

// Arti `needs` pada placeholder
export const NEEDS_LABELS = {
  dp_amount: "hanya terisi kalau DP yang diminta sudah diisi di booking",
  bank_account: "hanya terisi kalau sudah ada rekening",
  gallery: "hanya terisi kalau booking punya link gallery",
  payment: "hanya terisi kalau booking sudah punya pembayaran",
  client: "hanya terisi di tagih klien (gabungan semua booking klien)",
};

// Template bawaan (buatan super admin) punya source: "SYSTEM" dan is_editable: false.
// Hanya bisa dibaca; untuk mengubahnya, salin jadi template baru.
export function isBuiltInTemplate(template) {
  if (!template) return false;

  return template.source === "SYSTEM" || template.is_editable === false;
}

/* ----------------------------- Placeholder ----------------------------- */

const TOKEN = /\{([^{}\s]+)\}/g;

// Semua {kunci} yang dipakai di isi, tanpa duplikat.
export function findPlaceholders(body) {
  return [...new Set(Array.from((body ?? "").matchAll(TOKEN), (m) => m[1]))];
}

// Yang dipakai tapi tidak ada di daftar server. Daftar belum dimuat -> tidak
// memvonis apa pun (server tetap memvalidasi).
export function findUnknownPlaceholders(body, placeholders) {
  const known = new Set((placeholders ?? []).map((p) => p.key));
  if (known.size === 0) return [];

  return findPlaceholders(body).filter((key) => !known.has(key));
}

// Ganti {kunci} dengan contoh dari server. Yang tidak dikenal dibiarkan.
export function previewBody(body, placeholders) {
  const examples = new Map((placeholders ?? []).map((p) => [p.key, p.example]));

  return (body ?? "").replace(TOKEN, (match, key) =>
    examples.has(key) ? examples.get(key) : match,
  );
}

// Sisipkan token di posisi kursor (atau ganti teks yang disorot).
// Mengembalikan { text, caret }, atau null kalau hasilnya melewati batas panjang.
export function insertAtCaret(text, token, start, end, maxLength) {
  const from = start ?? text.length;
  const to = end ?? from;
  const next = text.slice(0, from) + token + text.slice(to);

  if (next.length > maxLength) return null;

  return { text: next, caret: from + token.length };
}

/* ------------------------- Placeholder belum terisi ------------------------- */

const PAYMENT_GROUP = {
  id: "payment",
  text: "Booking ini belum punya pembayaran.",
};

const MISSING_GROUPS = {
  dp: {
    id: "dp",
    text: 'DP yang diminta belum diisi di booking ini. Isi di kolom "DP yang Diminta".',
  },
  rekening: {
    id: "rekening",
    text: "Belum ada rekening. Tambahkan di Pengaturan.",
    href: "/settings",
  },
  link_drive: {
    id: "link_drive",
    text: "Booking ini belum punya link gallery.",
  },
  no_nota: PAYMENT_GROUP,
  judul_nota: PAYMENT_GROUP,
  label_bayar: PAYMENT_GROUP,
  jam_nota: PAYMENT_GROUP,
  // catatan_nota sengaja tidak ada: kosong itu normal dan bukan "missing"
};

// Placeholder yang tidak terisi bukan karena datanya kosong, tapi karena scope-nya bukan
// tempat ini: placeholder satu booking nggak terisi di tagih klien, dan placeholder
// tagih klien nggak terisi di chat booking. Data tidak bisa dilengkapi, jadi pesannya beda.
function describeOutOfScope(place, keys) {
  const list = keys.map((key) => `{${key}}`).join(", ");

  return {
    id: `scope-${place}`,
    outOfScope: true,
    text:
      place === "client"
        ? `Khusus satu booking, tidak terisi di tagih klien: ${list}.`
        : `Khusus tagih klien, tidak terisi di chat booking: ${list}.`,
  };
}

// keys = data.missing dari render. Beberapa kunci bisa satu penyebab
// (semua placeholder nota -> "belum ada pembayaran"), jadi digabung.
//
// place = "booking" | "client" (render yang sedang dipakai) dan placeholders = daftar dari
// GET /chat-templates/placeholders (butuh field `scope`). Keduanya opsional: tanpa salah satunya
// semua kunci dijelaskan seperti biasa.
export function describeMissing(keys, { place, placeholders } = {}) {
  const scopeOf = new Map((placeholders ?? []).map((p) => [p.key, p.scope]));
  const outOfScope = [];
  const seen = new Set();
  const result = [];

  for (const key of keys ?? []) {
    const scope = scopeOf.get(key);

    if (place && scope && scope !== "both" && scope !== place) {
      outOfScope.push(key);
      continue;
    }

    const group = MISSING_GROUPS[key] ?? {
      id: key,
      text: `{${key}} belum bisa diisi.`,
    };

    if (seen.has(group.id)) continue;
    seen.add(group.id);
    result.push(group);
  }

  // Yang tidak mungkin diisi di tempat ini ditaruh paling atas
  if (outOfScope.length > 0) {
    result.unshift(describeOutOfScope(place, outOfScope));
  }

  return result;
}
