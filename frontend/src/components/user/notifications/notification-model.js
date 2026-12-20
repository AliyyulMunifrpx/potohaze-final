// Taruh sebagai components/user/notifications/notification-model.js
// Logika murni notifikasi: tujuan klik per tipe, dan waktu relatif.

import { formatDate } from "../../../lib/format.js";

// SESUAIKAN dengan route di proyekmu. Hanya di sini yang perlu diubah.
export const NOTIFICATION_ROUTES = {
  bookings: "/booking",
  booking: (id) => `/booking?booking=${encodeURIComponent(id)}`, // buka booking tertentu
  bookingRequests: "/booking-requests",
  plan: "/subscriptions", // halaman langganan / upgrade
};

/** Tujuan saat notifikasi diklik. null = tidak ada halaman terkait (hanya ditandai dibaca). */
export function getNotificationHref(n) {
  const data = n?.data ?? {};
  switch (n?.type) {
    case "BOOKING_REQUEST":
      return NOTIFICATION_ROUTES.bookingRequests;
    case "SUBSCRIPTION_PAID":
    case "SUBSCRIPTION_PAYMENT_FAILED":
    case "PLAN_ENDING":
    case "PLAN_EXPIRED":
      return NOTIFICATION_ROUTES.plan;
    case "GALLERY_SELECTED":
    case "SESSION_REMINDER":
    case "DEADLINE_SOON":
    case "DEADLINE_OVERDUE":
    case "DP_UNPAID":
    case "PAYMENT_DUE":
      return data.booking_id
        ? NOTIFICATION_ROUTES.booking(data.booking_id)
        : NOTIFICATION_ROUTES.bookings;
    default:
      return null;
  }
}

/** "Baru saja", "5 menit lalu", "2 jam lalu", "3 hari lalu"; lebih lama dari seminggu = tanggal. `now` bisa disuntik untuk tes. */
export function relativeTime(
  iso,
  { now = Date.now(), timeZone = "Asia/Jakarta" } = {},
) {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "";
  const sec = Math.max(0, Math.floor((now - t) / 1000));
  if (sec < 60) return "Baru saja";
  if (sec < 3600) return `${Math.floor(sec / 60)} menit lalu`;
  if (sec < 86400) return `${Math.floor(sec / 3600)} jam lalu`;
  if (sec < 7 * 86400) return `${Math.floor(sec / 86400)} hari lalu`;
  return formatDate(iso, timeZone);
}

/** Teks badge lonceng. null = tidak ada badge. */
export function badgeText(unread) {
  if (!unread || !(unread.count > 0)) return null;
  return unread.more || unread.count > 99 ? "99+" : String(unread.count);
}
