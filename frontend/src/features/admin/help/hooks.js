"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  fetchAdminHelpPages,
  fetchAdminHelpPage,
  createHelpPage,
  updateHelpPage,
  deleteHelpPage,
  fetchAdminHelpAssets,
  uploadHelpAsset,
  deleteHelpAsset,
} from "./api.js";

// Query Keys
const KEYS = {
  pages: ["admin-help-pages"],
  page: (id) => ["admin-help-page", id],
  assets: ["admin-help-assets"],
};

// ========================
// PAGES
// ========================

export function useAdminHelpPages() {
  return useQuery({
    queryKey: KEYS.pages,
    queryFn: fetchAdminHelpPages,
  });
}

export function useAdminHelpPage(id) {
  return useQuery({
    queryKey: KEYS.page(id),
    queryFn: () => fetchAdminHelpPage(id),
    enabled: Boolean(id),
  });
}

export function useCreateHelpPage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createHelpPage,

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEYS.pages });
      queryClient.invalidateQueries({ queryKey: KEYS.assets });
    },
  });
}

export function useUpdateHelpPage(id) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) => updateHelpPage(id, payload),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEYS.pages });
      queryClient.invalidateQueries({ queryKey: KEYS.page(id) });
      queryClient.invalidateQueries({ queryKey: KEYS.assets });
    },
  });
}

export function useDeleteHelpPage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteHelpPage,

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: KEYS.pages });
      queryClient.invalidateQueries({ queryKey: KEYS.assets });
    },
  });
}

// ========================
// ASSETS
// ========================

export function useAdminHelpAssets(enabled = true) {
  return useQuery({
    queryKey: KEYS.assets,
    queryFn: fetchAdminHelpAssets,
    enabled,
  });
}

export function useUploadHelpAsset() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: uploadHelpAsset,

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEYS.assets });
    },
  });
}

export function useDeleteHelpAsset() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteHelpAsset,

    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: KEYS.assets });
    },
  });
}
