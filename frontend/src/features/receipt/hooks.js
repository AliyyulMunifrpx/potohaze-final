import { useQuery } from "@tanstack/react-query";
import { fetchReceipt } from "./api.js"; // sesuaikan nama file api-nya

// Key-nya di bawah ["booking", id], jadi otomatis kadaluarsa saat pembayaran atau
// total booking berubah (invalidateQueries({ queryKey: ["booking", id] })).
// staleTime 0: kuitansi memang dihitung ulang setiap dibuka.
export function useReceipt(bookingId, paymentId, { tz } = {}) {
  return useQuery({
    queryKey: ["booking", bookingId, "receipt", paymentId, tz ?? null],
    queryFn: () => fetchReceipt({ bookingId, paymentId, tz }),
    enabled: Boolean(bookingId && paymentId),
    staleTime: 0,
  });
}
