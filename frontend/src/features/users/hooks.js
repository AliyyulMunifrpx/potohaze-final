"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { fetchAdminUsers, fetchAdminStats, updateUserStatus } from "./api.js";

const USERS_KEY = ["admin-users"];
const STATS_KEY = ["admin-stats"];

// GET: Daftar user
export function useAdminUsers({ page = 1, limit = 20, search = "" } = {}) {
  return useQuery({
    queryKey: [...USERS_KEY, { page, limit, search: search.trim() }],
    queryFn: () => fetchAdminUsers({ page, limit, search }),
    placeholderData: keepPreviousData,
  });
}

// GET: Statistik admin
export function useAdminStats() {
  return useQuery({
    queryKey: STATS_KEY,
    queryFn: fetchAdminStats,
  });
}

// PATCH: Suspend / aktifkan user
export function useUpdateUserStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateUserStatus,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: USERS_KEY,
      });

      queryClient.invalidateQueries({
        queryKey: STATS_KEY,
      });
    },
  });
}
