"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchAdminComproTemplates, createComproTemplate } from "./api.js"; // sesuaikan nama file api-nya

const TEMPLATES_KEY = ["admin-compro-templates"];

// Semua template (aktif dan nonaktif), lengkap dengan schema dan profiles_using.
export function useAdminComproTemplates() {
  return useQuery({
    queryKey: TEMPLATES_KEY,
    queryFn: fetchAdminComproTemplates,
  });
}

// mutateAsync(payload)
export function useCreateComproTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createComproTemplate,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: TEMPLATES_KEY });
    },
  });
}
