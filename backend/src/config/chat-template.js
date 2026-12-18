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
export const MAX_BANK_ACCOUNTS = 10;

// key = nama di dalam kurung kurawal. `needs` = data yang harus ada supaya terisi; kalau belum ada,
// placeholder dibiarkan apa adanya dan dimasukkan ke `missing` di response render.
export const CHAT_PLACEHOLDERS = Object.freeze([
  { key: "nama", example: "Andi Pratama", description: "Nama klien (di booking)", needs: null },
  { key: "panggilan", example: "Andi", description: "Panggilan klien = kata pertama dari nama", needs: null },
  { key: "paket", example: "Wisuda Silver", description: "Nama paket", needs: null },
  { key: "jenis_sesi", example: "Wisuda", description: "Jenis sesi", needs: null },
  { key: "universitas", example: "UGM", description: "Universitas / instansi", needs: null },
  { key: "tanggal", example: "Kamis, 10 Desember 2026", description: "Tanggal sesi (hari, tanggal bulan tahun)", needs: null },
  { key: "tanggal_pendek", example: "10 Des 2026", description: "Tanggal sesi singkat", needs: null },
  { key: "jam", example: "09.00 - 11.00 WIB", description: "Jam mulai - selesai sesi + zona waktu", needs: null },
  { key: "lokasi", example: "Kampus UGM", description: "Lokasi sesi", needs: null },
  { key: "jumlah_orang", example: "2", description: "Jumlah orang", needs: null },
  { key: "hari_lagi", example: "3 hari lagi", description: "Berapa hari lagi sesi (hari ini / besok / N hari lagi / N hari yang lalu)", needs: null },
  { key: "total", example: "Rp450.000", description: "Total tagihan booking", needs: null },
  { key: "dp", example: "Rp150.000", description: "DP yang MASIH harus dibayar = DP diminta dikurangi DP yang sudah dibayar", needs: "dp_amount" },
  { key: "dibayar", example: "Rp250.000", description: "Total yang sudah dibayar (semua pembayaran)", needs: null },
  { key: "sisa", example: "Rp200.000", description: "Sisa tagihan (total dikurangi dibayar)", needs: null },
  { key: "info_sisa", example: "Sisa pembayaran Rp200.000", description: "Kalimat sisa tagihan, atau \"Pembayaran sudah lunas\"", needs: null },
  { key: "status_bayar", example: "Belum lunas", description: "Belum bayar / Belum lunas / Lunas", needs: null },
  { key: "rekening", example: "BCA 1234567890 a.n. Hann", description: "Daftar rekening (satu baris per rekening)", needs: "bank_account" },
  { key: "link_drive", example: "https://drive.google.com/...", description: "Link Google Drive gallery booking", needs: "gallery" },
  // Placeholder tagihan level KLIEN (dipakai endpoint render klien: tombol chat di data klien / dashboard "klien belum lunas").
  // Di render booking, ketiganya nggak terisi (placeholder dibiarkan dan masuk `missing`).
  { key: "piutang", example: "Rp450.000", description: "Total sisa tagihan SEMUA booking klien yang belum lunas (angkanya sama dengan di dashboard). Hanya terisi di render klien", needs: "client" },
  { key: "jumlah_booking", example: "2", description: "Jumlah booking klien yang masih punya sisa tagihan. Hanya terisi di render klien", needs: "client" },
  { key: "rincian", example: "• Wisuda, 10 Des 2026 — sisa Rp200.000\n• Prewedding, 20 Des 2026 — sisa Rp250.000", description: "Satu baris per booking yang belum lunas (jenis sesi, tanggal sesi, sisa), urut dari sesi terlama. Hanya terisi di render klien", needs: "client" },
  { key: "no_nota", example: "INV-5YNPQD9A-002", description: "Nomor invoice pembayaran", needs: "payment" },
  { key: "judul_nota", example: "Invoice Cicilan", description: "Invoice DP / Invoice Cicilan / Invoice Lunas (sesuai jenis pembayaran)", needs: "payment" },
  { key: "label_bayar", example: "Cicilan 2", description: "DP / Cicilan N / Pelunasan", needs: "payment" },
  { key: "catatan_nota", example: "Transfer BCA", description: "Catatan pembayaran (kosong kalau tidak ada catatan)", needs: "payment" },
  { key: "jam_nota", example: "14.05 WIB", description: "Jam pembayaran dicatat", needs: "payment" },
]);

export const PLACEHOLDER_KEYS = Object.freeze(CHAT_PLACEHOLDERS.map((p) => p.key));
