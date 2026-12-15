"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  fetchComproTemplates,
  fetchComproTemplate,
  fetchMyCompro,
  createCompro,
  updateCompro,
  publishCompro,
  unpublishCompro,
  deleteCompro,
  deleteComproAsset,
  fetchComproAssets,
  uploadComproAsset,
} from "./user-api.js";

const KEYS = {
  profile: ["my-compro"],
  templates: ["compro-templates"],
  assets: ["compro-assets"],
};

// GET: Template aktif
export function useComproTemplates() {
  return useQuery({
    queryKey: KEYS.templates,
    queryFn: fetchComproTemplates,
  });
}

// GET: Detail template
export { fetchComproTemplate };

// GET: Compro milik user
export function useMyCompro() {
  return useQuery({
    queryKey: KEYS.profile,
    queryFn: fetchMyCompro,
  });
}

// POST: Buat compro
export function useCreateCompro() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createCompro,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEYS.profile });
    },
  });
}

// PATCH: Update compro
export function useUpdateCompro() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateCompro,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEYS.profile });
    },
  });
}

// POST: Publish compro
export function usePublishCompro() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: publishCompro,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEYS.profile });
    },
  });
}

// POST: Unpublish compro
export function useUnpublishCompro() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: unpublishCompro,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEYS.profile });
    },
  });
}

// DELETE: Hapus compro
export function useDeleteCompro() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteCompro,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEYS.profile });
    },
  });
}

// DELETE: Hapus foto dari galeri
export function useDeleteComproAsset() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteComproAsset,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: KEYS.assets });
    },
  });
}

// GET: Galeri foto user
export function useComproAssets(enabled = true) {
  return useQuery({
    queryKey: KEYS.assets,
    queryFn: fetchComproAssets,
    enabled,
  });
}

// POST: Upload foto
export function useUploadComproAsset() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: uploadComproAsset,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KEYS.assets });
    },
  });
}
