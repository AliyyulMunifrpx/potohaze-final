import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { fetchCalendar } from "./api.js";

export function useCalendar(params) {
  return useQuery({
    queryKey: ["calendar", params],
    queryFn: () => fetchCalendar(params),
    placeholderData: keepPreviousData, // bulan lama tetap tampil saat pindah bulan
    staleTime: 30 * 1000,
  });
}
