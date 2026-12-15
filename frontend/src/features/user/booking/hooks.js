import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  fetchBookings,
  fetchBooking,
  updateBooking,
  deleteBooking,
  fetchBookingChecklist,
  fetchBookingModalItems,
  fetchBookingPayments,
  fetchBookingWorkflows,
  updateBookingWorkflow,
  createBooking,
  createBookingPayment,
  updateBookingPayment,
  deleteBookingPayment,
} from "./api.js"; // sesuaikan nama file api-nya

// queryKey lain yang datanya ikut berubah saat sebuah booking berubah.
// Sesuaikan dengan queryKey di hooks masing-masing. Kalau tidak cocok tidak
// error, hanya saja datanya tidak ikut ter-refresh.
const RELATED_KEYS = [
  ["bookings"], // daftar booking (prefix dari ["bookings", params])
  ["dashboard"],
  ["report"], // laporan: uang masuk dan penjualan ikut berubah
  ["pipeline"],
  ["calendar"],
  ["customers"],
  ["customer"], // detail klien: ringkasan dan riwayat booking
];

function invalidateRelated(queryClient) {
  RELATED_KEYS.forEach((queryKey) =>
    queryClient.invalidateQueries({ queryKey }),
  );
}

// Sudah ada
export function useBookings(params) {
  return useQuery({
    queryKey: ["bookings", params],
    queryFn: () => fetchBookings(params),
    placeholderData: keepPreviousData, // data lama tetap tampil saat pindah halaman / filter
    staleTime: 30 * 1000,
  });
}

// Detail satu booking. Kirim null/undefined untuk menahan fetch
// (modal memakai useBooking(open ? bookingId : null)).
export function useBooking(id) {
  return useQuery({
    queryKey: ["booking", id],
    queryFn: () => fetchBooking(id),
    enabled: Boolean(id),
    staleTime: 30 * 1000,
  });
}

// Dipanggil: mutateAsync({ id, payload })
export function useUpdateBooking() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateBooking,
    onSuccess: (updated, { id }) => {
      // Detail langsung diperbarui dari respons, tanpa menunggu fetch ulang
      if (updated) queryClient.setQueryData(["booking", id], updated);
      invalidateRelated(queryClient);
    },
  });
}

// Dipanggil: mutateAsync({ id })
export function useDeleteBooking() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteBooking,
    onSuccess: () => {
      // Sengaja tidak removeQueries(["booking", id]): modal masih terbuka
      // sebentar dan akan fetch ulang id yang sudah hilang (404 + toast error).
      invalidateRelated(queryClient);
    },
  });
}

// Tiga hook di bawah memakai key ["booking", id, "..."], jadi
// invalidateQueries({ queryKey: ["booking", id] }) me-refresh detail, pembayaran,
// modal, dan ceklis sekaligus. Pakai itu di onSuccess mutation pembayaran / modal / ceklis.

export function useBookingPayments(id) {
  return useQuery({
    queryKey: ["booking", id, "payments"],
    queryFn: () => fetchBookingPayments(id),
    enabled: Boolean(id),
    staleTime: 30 * 1000,
  });
}

export function useBookingModalItems(id) {
  return useQuery({
    queryKey: ["booking", id, "modal"],
    queryFn: () => fetchBookingModalItems(id),
    enabled: Boolean(id),
    staleTime: 30 * 1000,
  });
}

export function useBookingChecklist(id) {
  return useQuery({
    queryKey: ["booking", id, "checklist"],
    queryFn: () => fetchBookingChecklist(id),
    enabled: Boolean(id),
    staleTime: 30 * 1000,
  });
}

export function useBookingWorkflows(id) {
  return useQuery({
    queryKey: ["booking", id, "workflows"],
    queryFn: () => fetchBookingWorkflows(id),
    enabled: Boolean(id),
    staleTime: 30 * 1000,
  });
}

// Dipanggil: mutateAsync({ bookingId, workflowBookingId, payload })
export function useUpdateBookingWorkflow() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateBookingWorkflow,
    onSuccess: (_, { bookingId }) => {
      // Mengubah finish_at bisa mengubah STATUS booking (semua tahap selesai ->
      // COMPLETED, tahap dibuka lagi -> CONFIRMED), dan respons PATCH tidak
      // membawa status itu. ["booking", id] meliputi detail booking dan daftar
      // tahapnya sekaligus, jadi keduanya diambil ulang.
      queryClient.invalidateQueries({ queryKey: ["booking", bookingId] });
      // Daftar booking, pipeline, dan dashboard juga menampilkan status / progres
      invalidateRelated(queryClient);
    },
  });
}

// Dipanggil: mutateAsync(payload)
// Error yang perlu ditangani di form: BOOKING_LIMIT_REACHED, CUSTOMER_LIMIT_REACHED (403),
// BOOKING_NAME_FORBIDDEN, NAME_REQUIRED, INVALID_TIME_RANGE, INVALID_DEADLINE,
// PACKAGE_INACTIVE, TOTAL_PRICE_TOO_LARGE (400).
export function useCreateBooking() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createBooking,
    onSuccess: (created) => {
      // Detailnya sudah ada, jadi kalau modal detail dibuka tidak perlu fetch lagi
      if (created?.id)
        queryClient.setQueryData(["booking", created.id], created);
      // Daftar booking, dashboard, pipeline, kalender, dan klien (bisa terbentuk
      // klien baru dari nomor WA) ikut berubah
      invalidateRelated(queryClient);
    },
  });
}

// Pembayaran mengubah paid / remaining / dp_* di detail booking, daftar pembayaran,
// dan angka di dashboard. ["booking", id] meliputi detail + semua sub-query-nya.
function invalidateAfterPayment(queryClient, bookingId) {
  queryClient.invalidateQueries({ queryKey: ["booking", bookingId] });
  invalidateRelated(queryClient);
}

// Dipanggil: mutateAsync({ bookingId, payload })
export function useCreateBookingPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createBookingPayment,
    onSuccess: (_, { bookingId }) =>
      invalidateAfterPayment(queryClient, bookingId),
  });
}

// Dipanggil: mutateAsync({ bookingId, paymentId, payload })
export function useUpdateBookingPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateBookingPayment,
    onSuccess: (_, { bookingId }) =>
      invalidateAfterPayment(queryClient, bookingId),
  });
}

// Dipanggil: mutateAsync({ bookingId, paymentId })
export function useDeleteBookingPayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteBookingPayment,
    onSuccess: (_, { bookingId }) =>
      invalidateAfterPayment(queryClient, bookingId),
  });
}
