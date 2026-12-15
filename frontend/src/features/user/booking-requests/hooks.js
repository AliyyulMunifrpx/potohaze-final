"use client";

import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  fetchBookingRequests,
  fetchPendingRequestCount,
  acceptBookingRequest,
  rejectBookingRequest,
} from "./api.js";

// Sesuaikan dengan query key yang digunakan feature terkait
const BOOKINGS_KEYS = [
  ["bookings"],
  ["booking"],
  ["customers"],
  ["customer"],
  ["notifications"],
  ["dashboard"],
];

const KEYS = {
  requests: (status) => ["booking-requests", status],
  pending: ["booking-requests-pending"],
};

export function useBookingRequests(status = "PENDING") {
  return useInfiniteQuery({
    queryKey: KEYS.requests(status),
    initialPageParam: null,

    queryFn: ({ pageParam }) =>
      fetchBookingRequests({
        status,
        cursor: pageParam,
      }),

    getNextPageParam: (last) => last?.data?.next_cursor ?? undefined,
  });
}

export function usePendingRequestCount() {
  return useQuery({
    queryKey: KEYS.pending,
    queryFn: fetchPendingRequestCount,

    select: (body) =>
      body?.data?.pending ?? {
        count: 0,
        more: false,
      },

    staleTime: 30 * 1000,
  });
}

function useRefreshRequests() {
  const queryClient = useQueryClient();

  return () => {
    queryClient.invalidateQueries({
      queryKey: ["booking-requests"],
    });

    queryClient.invalidateQueries({
      queryKey: KEYS.pending,
    });
  };
}

// Terima permintaan booking
export function useAcceptBookingRequest() {
  const queryClient = useQueryClient();
  const refresh = useRefreshRequests();

  return useMutation({
    mutationFn: acceptBookingRequest,

    onSuccess: () => {
      BOOKINGS_KEYS.forEach((queryKey) => {
        queryClient.invalidateQueries({ queryKey });
      });
    },

    onSettled: refresh,
  });
}

// Tolak permintaan booking
export function useRejectBookingRequest() {
  const queryClient = useQueryClient();
  const refresh = useRefreshRequests();

  return useMutation({
    mutationFn: rejectBookingRequest,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["notifications"],
      });
    },

    onSettled: refresh,
  });
}
