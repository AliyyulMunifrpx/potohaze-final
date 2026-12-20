import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api from "../../../lib/api/client.js"; // sesuaikan path & nama client

// Key cache sesuai catatan docs: ["subscription"] (GET /subscription) dan ["me"]
const SUBSCRIPTION_KEY = ["subscription"];
const ME_KEY = ["me"];

// GET /api/subscription/plans
// Response: { plans: [{ code, name, days, price }] }. `price` hanya tampilan, harga yang
// dipakai saat bayar selalu dari server.
async function fetchPlans() {
  const res = await api.get("/subscription/plans");
  return res.data.data.plans; // sesuaikan kalau client lo sudah meng-unwrap response
}

export function usePlans() {
  return useQuery({
    queryKey: [...SUBSCRIPTION_KEY, "plans"],
    queryFn: fetchPlans,
    staleTime: 5 * 60 * 1000,
  });
}

// POST /api/subscription/start-trial
// Tanpa body. Hanya dari akun plan NONE, sekali seumur akun (409 TRIAL_NOT_AVAILABLE).
// Response: subscription terbaru.
async function startTrial() {
  const res = await api.post("/subscription/start-trial");
  return res.data.data;
}

export function useStartTrial() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: startTrial,
    onSuccess: (subscription) => {
      queryClient.setQueryData(SUBSCRIPTION_KEY, subscription);
      queryClient.invalidateQueries({ queryKey: ME_KEY });
    },
  });
}

// POST /api/subscription/checkout
// body: { plan_code: "PRO_30" | "PRO_365" } (field lain ditolak 400).
// Response 201 order baru / 200 order PENDING yang sama dipakai ulang, dengan checkout_url
// (halaman bayar Fintar). Pemanggil mengarahkan user: window.location.href = checkout_url.
async function checkout({ planCode }) {
  const res = await api.post("/subscription/checkout", { plan_code: planCode });
  return res.data.data;
}

export function useCheckout() {
  return useMutation({ mutationFn: checkout });
}

// GET /api/subscription/orders/:id
// Response: { order, subscription }. Dipakai polling setelah user kembali dari halaman bayar:
// berhenti kalau order.status bukan PENDING (atau poll = false). Begitu PAID, subscription
// terbaru langsung dimasukkan ke cache supaya seluruh aplikasi ikut berubah.
async function fetchOrder(orderId) {
  const res = await api.get(`/subscription/orders/${orderId}`);
  return res.data.data;
}

const POLL_INTERVAL_MS = 3000;

export function useSubscriptionOrder(orderId, { poll = true } = {}) {
  const queryClient = useQueryClient();

  return useQuery({
    queryKey: [...SUBSCRIPTION_KEY, "orders", orderId],
    enabled: Boolean(orderId),
    queryFn: async () => {
      const data = await fetchOrder(orderId);

      if (data?.order?.status === "PAID") {
        queryClient.setQueryData(SUBSCRIPTION_KEY, data.subscription);
        queryClient.invalidateQueries({ queryKey: ME_KEY });
      }

      return data;
    },
    refetchInterval: (query) =>
      poll && query.state.data?.order?.status === "PENDING"
        ? POLL_INTERVAL_MS
        : false,
  });
}
