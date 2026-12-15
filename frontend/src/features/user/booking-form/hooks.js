"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { fetchBookingForm, saveBookingForm } from "./api.js";

const KEYS = {
  bookingForm: ["booking-form"],
};

// Ambil pengaturan booking form
export function useBookingForm() {
  return useQuery({
    queryKey: KEYS.bookingForm,
    queryFn: fetchBookingForm,
  });
}

// Simpan pengaturan booking form
export function useSaveBookingForm() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: saveBookingForm,

    onSuccess: (data) => {
      queryClient.setQueryData(KEYS.bookingForm, data);
    },
  });
}
