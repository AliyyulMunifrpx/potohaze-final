"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchHelpPages, fetchHelpPage } from "./api.js";

// 404 tidak perlu diulang
const retry = (count, err) => err?.response?.status !== 404 && count < 2;

// Daftar halaman bantuan
export function useHelpPages() {
  return useQuery({
    queryKey: ["help-pages"],
    queryFn: fetchHelpPages,
    staleTime: 10 * 60 * 1000,
    retry,
  });
}

// Detail halaman bantuan
export function useHelpPage(key, enabled = true) {
  return useQuery({
    queryKey: ["help-page", key],
    queryFn: () => fetchHelpPage(key),
    enabled: Boolean(key) && enabled,
    staleTime: 5 * 60 * 1000,
    retry,
  });
}
