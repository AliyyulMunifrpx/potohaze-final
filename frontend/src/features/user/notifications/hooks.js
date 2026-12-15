"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  fetchUnreadCount,
  fetchNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "./api.js";

export const POLL_MS = 60_000;

export const NOTIFICATION_KEYS = {
  all: ["notifications"],
  count: ["notifications", "unread-count"],
  list: (unreadOnly) => [
    "notifications",
    "list",
    { unreadOnly: Boolean(unreadOnly) },
  ],
};

// Jumlah notifikasi belum dibaca
export function useUnreadCount() {
  return useQuery({
    queryKey: NOTIFICATION_KEYS.count,
    queryFn: fetchUnreadCount,
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    retry: 1,
  });
}

// Daftar notifikasi dengan infinite query
export function useNotifications({ unreadOnly = false, enabled = true } = {}) {
  const queryClient = useQueryClient();

  return useInfiniteQuery({
    queryKey: NOTIFICATION_KEYS.list(unreadOnly),
    enabled,
    initialPageParam: null,

    queryFn: async ({ pageParam }) => {
      const page = await fetchNotifications({
        pageParam,
        unreadOnly,
      });

      // Halaman pertama sekaligus memperbarui jumlah notifikasi
      if (!pageParam && page.unread) {
        queryClient.setQueryData(NOTIFICATION_KEYS.count, page.unread);
      }

      return page;
    },

    getNextPageParam: (last) => last?.next_cursor ?? undefined,

    refetchOnMount: "always",
  });
}

// Tandai satu notifikasi sebagai dibaca
export function useMarkNotificationRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: markNotificationRead,

    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: NOTIFICATION_KEYS.all,
      }),
  });
}

// Tandai semua notifikasi sebagai dibaca
export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: markAllNotificationsRead,

    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: NOTIFICATION_KEYS.all,
      }),
  });
}
