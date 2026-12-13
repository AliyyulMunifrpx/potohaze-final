import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { fetchReport } from "./api.js"; // sesuaikan nama file api-nya

// options.enabled: tahan fetch selama rentang kustom belum valid.
// keepPreviousData: laporan lama tetap tampil saat ganti periode (tidak berkedip).
export function useReport({ from, to, tz } = {}, { enabled = true } = {}) {
  return useQuery({
    queryKey: ["report", from ?? null, to ?? null, tz ?? null],
    queryFn: () => fetchReport({ from, to, tz }),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
  });
}
