"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchCollageTemplates,
  fetchAdminCollageTemplates,
  fetchAdminCollageTemplate,
  createCollageTemplate,
  updateCollageTemplate,
  deleteCollageTemplate,
  fetchAdminCollageAssets,
  uploadCollageAsset,
  deleteCollageAsset,
} from "./api.js"; // sesuaikan nama file api-nya

const USER_TEMPLATES_KEY = ["collage-templates"];
const TEMPLATES_KEY = ["admin-collage-templates"];
const templateKey = (id) => ["admin-collage-template", id];
const ASSETS_KEY = ["admin-collage-assets"];

// Daftar template untuk USER (hanya yang aktif).
export function useCollageTemplates() {
  return useQuery({
    queryKey: USER_TEMPLATES_KEY,
    queryFn: fetchCollageTemplates,
    staleTime: 5 * 60 * 1000,
  });
}

export function useAdminCollageTemplates() {
  return useQuery({
    queryKey: TEMPLATES_KEY,
    queryFn: fetchAdminCollageTemplates,
  });
}

export function useAdminCollageTemplate(id) {
  return useQuery({
    queryKey: templateKey(id),
    queryFn: () => fetchAdminCollageTemplate(id),
    enabled: Boolean(id),
  });
}

export function useAdminCollageAssets() {
  return useQuery({
    queryKey: ASSETS_KEY,
    queryFn: fetchAdminCollageAssets,
  });
}

// mutateAsync(payload)
export function useCreateCollageTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createCollageTemplate,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TEMPLATES_KEY });
    },
  });
}

// mutateAsync(payload)
export function useUpdateCollageTemplate(id) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) => updateCollageTemplate(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TEMPLATES_KEY });
      queryClient.invalidateQueries({ queryKey: templateKey(id) });
    },
  });
}

// Hapus template. Daftar dimuat ulang juga kalau gagal (mis. 404 karena sudah terhapus di tempat lain).
// mutateAsync(id)
export function useDeleteCollageTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteCollageTemplate,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: TEMPLATES_KEY });
    },
  });
}

// mutateAsync({ name, file })
export function useUploadCollageAsset() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: uploadCollageAsset,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ASSETS_KEY });
    },
  });
}

// Hapus gambar dari perpustakaan. Belum dipakai di UI mana pun (menunggu halaman daftar gambar).
// Gambar yang masih dipakai template ditolak 409 COLLAGE_ASSET_IN_USE dengan
// details: { templates: [{ id, key, name }] }, yang sebaiknya ditampilkan ke admin.
// mutateAsync(id)
export function useDeleteCollageAsset() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteCollageAsset,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ASSETS_KEY });
    },
  });
}
