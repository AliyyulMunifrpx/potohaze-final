import { parseRupiahInput } from "./format.js";

export const trim = (value) => (value ?? "").trim();

export const maxLen = (max) => (value) =>
  (value ?? "").length > max ? `Maksimal ${max} karakter` : "";

export function validateWhatsapp(value) {
  const text = trim(value);

  if (text.length < 8 || text.length > 20) {
    return "Nomor WhatsApp 8-20 karakter";
  }

  if (!/^\+?[0-9 -]+$/.test(text)) {
    return "Hanya angka, spasi, dan tanda -, boleh diawali +";
  }

  return "";
}

export function validatePeople(value) {
  const number = Number(value);

  return Number.isInteger(number) && number >= 1
    ? ""
    : "Minimal 1 orang (bilangan bulat)";
}

// Opsional: kosong dianggap valid (dp_amount = null).
// Menerima "Rp 200.000" (hasil mask) maupun "200000".
export function validateDp(value) {
  const amount = parseRupiahInput(value);
  if (amount === null) return "";

  return amount >= 1 && amount <= 500000000
    ? ""
    : "DP harus antara Rp 1 sampai Rp 500.000.000";
}

// Opsional: dipanggil Form hanya kalau field tidak kosong.
export const validateEmail = (value) =>
  /^\S+@\S+\.\S+$/.test(trim(value)) ? "" : "Email tidak valid";

// Baris biaya tambahan di form booking: [{ additional_cost_id, price, note }]
// Tiap baris wajib pilih jenis biaya dan isi harga (maks 50 baris).
export function validateAdditionalCosts(rows) {
  if (!Array.isArray(rows)) return "";
  if (rows.length > 50) return "Maksimal 50 biaya tambahan";

  for (const row of rows) {
    const price = parseRupiahInput(row.price);
    if (!row.additional_cost_id || price === null) {
      return "Pilih jenis biaya dan isi harga di setiap baris";
    }
    if (price > 500000000) return "Harga maksimal Rp 500.000.000";
  }

  return "";
}

// Baris modal di form booking: [{ name, amount }]
// Tiap baris wajib punya nama (maks 150) dan nominal 0 - 500.000.000.
export function validateModalItems(rows) {
  if (!Array.isArray(rows)) return "";
  if (rows.length > 100) return "Maksimal 100 item modal";

  for (const row of rows) {
    const name = trim(row.name);
    const amount = parseRupiahInput(row.amount);

    if (!name || amount === null) {
      return "Isi nama dan nominal di setiap item modal";
    }
    if (name.length > 150) return "Nama item modal maksimal 150 karakter";
    if (amount > 500000000) return "Nominal maksimal Rp 500.000.000";
  }

  return "";
}
export const validateCostPrice = (value) => {
  const n = parseRupiahInput(value);
  if (n === null) return "Harga wajib diisi";
  if (n < 0) return "Harga tidak boleh negatif";
  if (n > 500_000_000) return "Harga maksimal Rp 500.000.000";
};
// Nominal modal booking: rupiah bulat 0 - 500.000.000 (wajib diisi)
export const validateModalAmount = (value) => {
  const n = parseRupiahInput(value);
  if (n === null) return "Nominal wajib diisi";
  if (n < 0) return "Nominal tidak boleh negatif";
  if (n > 500_000_000) return "Nominal maksimal Rp 500.000.000";
};
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

// File gambar: JPG / PNG / WebP, ukuran maksimal maxMb (sama dengan upload di server)
export const validateImageFile = (file, maxMb = 5) => {
  if (!file) return "Pilih file gambar";
  if (!IMAGE_TYPES.includes(file.type)) return "Format harus JPG, PNG, atau WebP";
  if (file.size > maxMb * 1024 * 1024) return `Ukuran maksimal ${maxMb} MB`;
};