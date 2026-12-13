import {
  formatDate,
  formatInstagram,
  formatTimeRange,
  zoneLabel,
} from "./format.js";

/*
  Pembantu untuk dokumen cetak (kuitansi pembayaran, dan nanti invoice booking):
  blok bisnis, klien, dan sesi punya bentuk data yang sama di keduanya.
*/

const PAYMENT_TYPES = { DP: "DP", INSTALLMENT: "Cicilan", FULL: "Pelunasan" };

// "DP" / "Cicilan N" / "Pelunasan", sama dengan {label_bayar} di template chat.
// N = urutan cicilan itu; earlier = pembayaran yang urutannya sebelum ini.
export function paymentLabel(payment, earlier = []) {
  if (payment.type === "INSTALLMENT") {
    const order = earlier.filter((p) => p.type === "INSTALLMENT").length + 1;
    return `Cicilan ${order}`;
  }

  return Object.hasOwn(PAYMENT_TYPES, payment.type)
    ? PAYMENT_TYPES[payment.type]
    : payment.type;
}

export const ITEM_KIND_LABELS = {
  PACKAGE: "Paket",
  ADDITIONAL_COST: "Biaya tambahan",
};

const filled = (value) =>
  value !== null && value !== undefined && String(value).trim() !== "";

const keepFilled = (pairs) =>
  pairs
    .filter(([, value]) => filled(value))
    .map(([label, value]) => ({ label, value }));

// Field bisnis yang belum diisi bernilai null: barisnya disembunyikan
export function businessLines(business) {
  return keepFilled([
    ["WhatsApp", business?.whatsapp],
    [
      "Instagram",
      filled(business?.instagram) ? formatInstagram(business.instagram) : null,
    ],
    ["TikTok", filled(business?.tiktok) ? `@${business.tiktok}` : null],
    ["Facebook", business?.facebook],
    ["Alamat", business?.address],
    ["Google", business?.google_link],
  ]);
}

// email, instagram, dan address hanya terisi kalau booking terhubung ke data klien
export function clientLines(client) {
  return keepFilled([
    ["WhatsApp", client?.whatsapp],
    ["Email", client?.email],
    [
      "Instagram",
      filled(client?.instagram) ? formatInstagram(client.instagram) : null,
    ],
    ["Instansi", client?.university_or_agency],
    ["Alamat", client?.address],
  ]);
}

export function bookingLines(booking, timeZone) {
  return keepFilled([
    ["Jenis sesi", booking?.session_type],
    [
      "Jumlah orang",
      filled(booking?.number_of_people)
        ? `${booking.number_of_people} orang`
        : null,
    ],
    [
      "Tanggal",
      booking?.start_at ? formatDate(booking.start_at, timeZone) : null,
    ],
    [
      "Jam",
      booking?.start_at
        ? `${formatTimeRange(booking.start_at, booking.end_at, timeZone)} ${zoneLabel(timeZone)}`
        : null,
    ],
    ["Lokasi", booking?.location],
  ]);
}
