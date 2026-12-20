// Jenis template = jenis tombol di detail booking. Tambah di sini kalau butuh tombol baru (tanpa migration).
export const CHAT_TEMPLATE_KINDS = Object.freeze([
  "DP_REQUEST", // minta DP klien
  "FOLLOW_UP", // follow up klien
  "PAYMENT_REMINDER", // pengingat pelunasan
  "SESSION_REMINDER", // pengingat jadwal sesi
  "SEND_INVOICE", // kirim nota / invoice
  "SEND_GALLERY", // kirim link Drive pilih foto
  "THANK_YOU", // ucapan terima kasih
  "GENERAL", // lain-lain
]);

export const MAX_CHAT_TEMPLATES_PER_USER = 50;
export const MAX_CHAT_TEMPLATE_BODY = 2000;
export const MAX_BANK_ACCOUNTS = 15;

// Tempat placeholder bisa dipakai (`scope`), supaya FE cuma menawarkan yang cocok:
//   "booking" = hanya di chat dari booking (terisi dari data sesi/pembayaran booking itu)
//   "client"  = hanya di chat dari data klien (tagihan SEMUA booking klien)
//   "both"    = terisi di keduanya (di chat klien = angka gabungan booking yang belum lunas)
// Kalau placeholder dipakai di tempat yang bukan scope-nya, tidak error: dibiarkan apa adanya dan masuk `missing`.
export const CHAT_PLACEHOLDER_SCOPES = Object.freeze([
  "booking",
  "client",
  "both",
]);

// key = nama di dalam kurung kurawal. `needs` = data yang harus ada supaya terisi; kalau belum ada,
// placeholder dibiarkan apa adanya dan dimasukkan ke `missing` di response render.
export const CHAT_PLACEHOLDERS = Object.freeze([
  {
    key: "nama",
    example: "Andi Pratama",
    description: "Nama klien (di booking)",
    scope: "both",
    needs: null,
  },
  {
    key: "panggilan",
    example: "Andi",
    description: "Panggilan klien = kata pertama dari nama",
    scope: "both",
    needs: null,
  },
  {
    key: "paket",
    example: "Wisuda Silver",
    description: "Nama paket",
    scope: "booking",
    needs: null,
  },
  {
    key: "jenis_sesi",
    example: "Wisuda",
    description: "Jenis sesi",
    scope: "booking",
    needs: null,
  },
  {
    key: "universitas",
    example: "UGM",
    description: "Universitas / instansi",
    scope: "booking",
    needs: null,
  },
  {
    key: "tanggal",
    example: "Kamis, 10 Desember 2026",
    description: "Tanggal sesi (hari, tanggal bulan tahun)",
    scope: "booking",
    needs: null,
  },
  {
    key: "tanggal_pendek",
    example: "10 Des 2026",
    description: "Tanggal sesi singkat",
    scope: "booking",
    needs: null,
  },
  {
    key: "jam",
    example: "09.00 - 11.00 WIB",
    description: "Jam mulai - selesai sesi + zona waktu",
    scope: "booking",
    needs: null,
  },
  {
    key: "lokasi",
    example: "Kampus UGM",
    description: "Lokasi sesi",
    scope: "booking",
    needs: null,
  },
  {
    key: "jumlah_orang",
    example: "2",
    description: "Jumlah orang",
    scope: "booking",
    needs: null,
  },
  {
    key: "hari_lagi",
    example: "3 hari lagi",
    description:
      "Berapa hari lagi sesi (hari ini / besok / N hari lagi / N hari yang lalu)",
    scope: "booking",
    needs: null,
  },
  {
    key: "total",
    example: "Rp450.000",
    description: "Total tagihan booking",
    scope: "both",
    needs: null,
  },
  {
    key: "dp",
    example: "Rp150.000",
    description:
      "DP yang MASIH harus dibayar = DP diminta dikurangi DP yang sudah dibayar",
    scope: "booking",
    needs: "dp_amount",
  },
  {
    key: "dibayar",
    example: "Rp250.000",
    description: "Total yang sudah dibayar (semua pembayaran)",
    scope: "both",
    needs: null,
  },
  {
    key: "sisa",
    example: "Rp200.000",
    description: "Sisa tagihan (total dikurangi dibayar)",
    scope: "both",
    needs: null,
  },
  {
    key: "info_sisa",
    example: "Sisa pembayaran Rp200.000",
    description: 'Kalimat sisa tagihan, atau "Pembayaran sudah lunas"',
    scope: "both",
    needs: null,
  },
  {
    key: "status_bayar",
    example: "Belum lunas",
    description: "Belum bayar / Belum lunas / Lunas",
    scope: "both",
    needs: null,
  },
  {
    key: "rekening",
    example: "BCA 1234567890 a.n. Hann",
    description: "Daftar rekening (satu baris per rekening)",
    scope: "both",
    needs: "bank_account",
  },
  {
    key: "link_drive",
    example: "https://drive.google.com/...",
    description: "Link Google Drive gallery booking",
    scope: "booking",
    needs: "gallery",
  },
  // Placeholder tagihan level KLIEN (dipakai endpoint render klien: tombol chat di data klien / dashboard "klien belum lunas").
  // Di render booking, ketiganya nggak terisi (placeholder dibiarkan dan masuk `missing`).
  {
    key: "piutang",
    example: "Rp450.000",
    description:
      "Total sisa tagihan SEMUA booking klien yang belum lunas (angkanya sama dengan di dashboard). Hanya terisi di render klien",
    scope: "client",
    needs: "client",
  },
  {
    key: "jumlah_booking",
    example: "2",
    description:
      "Jumlah booking klien yang masih punya sisa tagihan. Hanya terisi di render klien",
    scope: "client",
    needs: "client",
  },
  {
    key: "rincian",
    example:
      "• Wisuda, 10 Des 2026 — sisa Rp200.000\n• Prewedding, 20 Des 2026 — sisa Rp250.000",
    description:
      "Satu baris per booking yang belum lunas (jenis sesi, tanggal sesi, sisa), urut dari sesi terlama. Hanya terisi di render klien",
    scope: "client",
    needs: "client",
  },
  {
    key: "no_nota",
    example: "INV-5YNPQD9A-002",
    description: "Nomor invoice pembayaran",
    scope: "booking",
    needs: "payment",
  },
  {
    key: "judul_nota",
    example: "Invoice Cicilan",
    description:
      "Invoice DP / Invoice Cicilan / Invoice Lunas (sesuai jenis pembayaran)",
    scope: "booking",
    needs: "payment",
  },
  {
    key: "label_bayar",
    example: "Cicilan 2",
    description: "DP / Cicilan N / Pelunasan",
    scope: "booking",
    needs: "payment",
  },
  {
    key: "catatan_nota",
    example: "Transfer BCA",
    description: "Catatan pembayaran (kosong kalau tidak ada catatan)",
    scope: "booking",
    needs: "payment",
  },
  {
    key: "jam_nota",
    example: "14.05 WIB",
    description: "Jam pembayaran dicatat",
    scope: "booking",
    needs: "payment",
  },
]);

export const PLACEHOLDER_KEYS = Object.freeze(
  CHAT_PLACEHOLDERS.map((p) => p.key),
);
