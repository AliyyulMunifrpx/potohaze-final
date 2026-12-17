"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  fetchAdminComproTemplates,
  fetchAdminComproTemplate,
  createComproTemplate,
  updateComproTemplate,
  deleteComproTemplate,
  uploadComproTemplatePreview,
} from "./api.js";

const TEMPLATES_KEY = ["admin-compro-templates"];

// GET: Semua template
export function useAdminComproTemplates() {
  return useQuery({
    queryKey: TEMPLATES_KEY,
    queryFn: fetchAdminComproTemplates,
  });
}

// GET: Detail template
export function useAdminComproTemplate(id) {
  return useQuery({
    queryKey: [...TEMPLATES_KEY, id],
    queryFn: () => fetchAdminComproTemplate(id),
    enabled: Boolean(id),
  });
}

// POST: Buat template
export function useCreateComproTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createComproTemplate,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TEMPLATES_KEY });
    },
  });
}

// PATCH: Update template
export function useUpdateComproTemplate(id) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) => updateComproTemplate(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TEMPLATES_KEY });
      queryClient.invalidateQueries({
        queryKey: [...TEMPLATES_KEY, id],
      });
    },
  });
}

// PUT: Upload preview template
export function useUploadComproTemplatePreview(id) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (file) => uploadComproTemplatePreview(id, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TEMPLATES_KEY });
      queryClient.invalidateQueries({
        queryKey: [...TEMPLATES_KEY, id],
      });
    },
  });
}

// DELETE: Hapus template
export function useDeleteComproTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteComproTemplate,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: TEMPLATES_KEY });
    },
  });
}
