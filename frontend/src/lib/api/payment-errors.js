import { formatRupiah } from "../format.js";

// Kode error dari server. Cadangan beberapa lokasi karena bentuk envelope bisa beda.
export function getErrorCode(error) {
  return (
    error?.response?.data?.error?.code ??
    error?.response?.data?.code ??
    error?.response?.data?.error_code ??
    error?.code
  );
}

// Isi `details` pada error, mis. { remaining: 500000 }. Selalu mengembalikan objek.
export function getErrorDetails(error) {
  return (
    error?.response?.data?.error?.details ??
    error?.response?.data?.details ??
    {}
  );
}

const rp = (value) => (typeof value === "number" ? formatRupiah(value) : null);

// Tambahkan angka di ujung kalimat hanya kalau server mengirimnya.
const withAmount = (text, label, value) =>
  rp(value) ? `${text} ${label} ${rp(value)}.` : text;

/*
  Pesan untuk error pembayaran dan DP, lengkap dengan angkanya.
  Mengembalikan null kalau kodenya bukan salah satu dari ini, jadi pemanggil
  bisa jatuh ke normalizeApiError:

    notify.error(paymentErrorMessage(error) ?? normalizeApiError(error).message);
*/
export function paymentErrorMessage(error) {
  const code = getErrorCode(error);
  const d = getErrorDetails(error);

  switch (code) {
    case "PAYMENT_EXCEEDS_REMAINING":
      return withAmount(
        "Nominal melebihi sisa tagihan.",
        "Maksimal",
        d.remaining,
      );

    case "DP_EXCEEDS_LIMIT":
      return withAmount(
        "Total DP melebihi DP yang diminta.",
        "Sisa DP yang boleh dibayar:",
        d.remaining_dp,
      );

    case "DP_AMOUNT_NOT_SET":
      return 'Booking ini belum punya DP yang diminta. Isi "DP yang Diminta" di detail booking dulu, atau pilih tipe Cicilan / Pelunasan.';

    case "INSTALLMENT_EXCEEDS_LIMIT":
      return withAmount(
        "Melebihi jatah cicilan. DP yang belum dibayar harus dicatat sebagai tipe DP.",
        "Sisa jatah cicilan:",
        d.remaining_installment,
      );

    case "DP_EXCEEDS_TOTAL":
      return withAmount(
        "DP yang diminta tidak boleh melebihi total booking.",
        "Total booking:",
        d.total_price,
      );

    case "DP_BELOW_PAID":
      return withAmount(
        "DP yang diminta tidak boleh di bawah DP yang sudah dibayar.",
        "DP terbayar:",
        d.dp_paid,
      );

    case "DP_AMOUNT_TOO_HIGH":
      return withAmount(
        "DP terlalu besar karena jatah cicilan jadi lebih kecil dari cicilan yang sudah dibayar.",
        "DP maksimal:",
        d.max_dp_amount,
      );

    case "PAYMENT_NOT_FOUND":
      return "Pembayaran tidak ditemukan. Datanya mungkin sudah berubah, muat ulang dulu.";

    default:
      return null;
  }
}
