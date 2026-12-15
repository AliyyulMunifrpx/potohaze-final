"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  fetchPackages,
  fetchPackage,
  createPackage,
  updatePackage,
  deletePackage,
} from "./api.js";

// GET ALL
export function usePackages() {
  return useQuery({
    queryKey: ["packages"],
    queryFn: fetchPackages,
  });
}

// GET DETAIL
export function usePackage(id) {
  return useQuery({
    queryKey: ["package", id],
    queryFn: () => fetchPackage(id),
    enabled: Boolean(id),
  });
}

// CREATE
export function useCreatePackage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createPackage,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["packages"] });
    },
  });
}

// UPDATE
export function useUpdatePackage(id) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) => updatePackage(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["packages"] });
      queryClient.invalidateQueries({ queryKey: ["package", id] });
    },
  });
}

// DELETE
export function useDeletePackage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deletePackage,
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["packages"] });
    },
  });
}
