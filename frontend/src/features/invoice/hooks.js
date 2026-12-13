import { useQuery } from "@tanstack/react-query";
import { fetchInvoice } from "./api.js"; // sesuaikan nama file api-nya

// Key-nya di bawah ["booking", id], jadi otomatis kadaluarsa saat pembayaran atau
// total booking berubah (invalidateQueries({ queryKey: ["booking", id] })).
// staleTime 0: invoice memang dihitung ulang setiap dibuka.
export function useInvoice(bookingId, { tz } = {}) {
  return useQuery({
    queryKey: ["booking", bookingId, "invoice", tz ?? null],
    queryFn: () => fetchInvoice({ bookingId, tz }),
    enabled: Boolean(bookingId),
    staleTime: 0,
  });
}
