import api from "../../../lib/api/client.js";

const PAGE_SIZE = 20;

// Ambil jumlah notifikasi belum dibaca
export async function fetchUnreadCount() {
  const res = await api.get("/notifications/unread-count");

  return res.data.data ?? { count: 0, more: false };
}

// Ambil daftar notifikasi dengan cursor pagination
export async function fetchNotifications({ pageParam, unreadOnly }) {
  const qs = new URLSearchParams({
    limit: String(PAGE_SIZE),
  });

  if (unreadOnly) qs.set("unread", "true");
  if (pageParam) qs.set("cursor", pageParam);

  const res = await api.get(`/notifications?${qs}`);

  return (
    res.data.data ?? {
      items: [],
      next_cursor: null,
    }
  );
}

// Tandai satu notifikasi sebagai dibaca
export async function markNotificationRead(id) {
  const res = await api.patch(`/notifications/${encodeURIComponent(id)}/read`);

  return res.data.data;
}

// Tandai semua notifikasi sebagai dibaca
export async function markAllNotificationsRead() {
  const res = await api.post("/notifications/read-all");

  return res.data.data;
}
