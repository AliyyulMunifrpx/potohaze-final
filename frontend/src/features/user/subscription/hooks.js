import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchSubscription,
  fetchPlans,
  startTrial,
  checkout,
  fetchOrders,
  fetchOrder,
} from "./api.js"; // sesuaikan nama file api-nya

// ["subscription"] adalah prefix untuk semua key di bawahnya, jadi
// invalidateQueries({ queryKey: ["subscription"] }) me-refresh status, paket, dan order sekaligus.
export function useSubscription() {
  return useQuery({
    queryKey: ["subscription"],
    queryFn: fetchSubscription,
    staleTime: 30 * 1000,
  });
}

// Daftar paket dan client key hampir tidak pernah berubah
export function usePlans() {
  return useQuery({
    queryKey: ["subscription", "plans"],
    queryFn: fetchPlans,
    staleTime: 10 * 60 * 1000,
  });
}

export function useOrders() {
  return useQuery({
    queryKey: ["subscription", "orders"],
    queryFn: fetchOrders,
    staleTime: 30 * 1000,
  });
}

/*
  Satu order, dengan polling selama masih PENDING.
  pollUntil = batas waktu polling (ms epoch). Anjuran dokumen: tiap +-3 detik,
  maksimal +-2 menit; virtual account bisa lebih lama karena user transfer dulu.
*/
export function useOrder(orderId, { pollUntil = 0 } = {}) {
  return useQuery({
    queryKey: ["subscription", "orders", orderId],
    queryFn: () => fetchOrder(orderId),
    enabled: Boolean(orderId),
    staleTime: 0,
    refetchInterval: (query) =>
      query.state.data?.status === "PENDING" && Date.now() < pollUntil
        ? 3000
        : false,
  });
}

// Status akun (plan NONE -> TRIAL) dan data akun ikut berubah
function refreshAccount(queryClient) {
  queryClient.invalidateQueries({ queryKey: ["subscription"] });
  queryClient.invalidateQueries({ queryKey: ["me"] });
}

export function useStartTrial() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: startTrial,
    onSuccess: () => refreshAccount(queryClient),
  });
}

// mutateAsync({ planCode }) -> { orderId, snapToken, redirectUrl }
export function useCheckout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: checkout,
    // Order baru muncul di riwayat. Status akun BELUM berubah: PRO baru aktif
    // setelah Midtrans mengonfirmasi lunas, bukan saat checkout.
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["subscription", "orders"] }),
  });
}
