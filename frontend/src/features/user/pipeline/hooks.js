import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchPipeline, moveBookingStage } from "./api.js";

export const PIPELINE_KEY = ["pipeline"];

export function usePipeline() {
  return useQuery({
    queryKey: PIPELINE_KEY,
    queryFn: fetchPipeline,
    staleTime: 30 * 1000,
  });
}

/* ---------------- Pengubah cache (murni, tanpa efek samping) ---------------- */

// deadline terdekat di atas, yang belum punya deadline di bawah
const byDeadline = (a, b) => {
  if (!a.deadline && !b.deadline) return 0;
  if (!a.deadline) return 1;
  if (!b.deadline) return -1;
  return new Date(a.deadline) - new Date(b.deadline);
};

function findName(data, bookingId) {
  for (const col of data.columns) {
    const card = col.bookings.find((b) => b.booking_id === bookingId);
    if (card) return card.name;
  }
  return data.finished.bookings.find((b) => b.booking_id === bookingId)?.name;
}

function removeBooking(data, bookingId) {
  const columns = data.columns.map((col) => {
    const bookings = col.bookings.filter((b) => b.booking_id !== bookingId);
    return bookings.length === col.bookings.length
      ? col
      : { ...col, bookings, count: bookings.length };
  });

  const finishedBookings = data.finished.bookings.filter(
    (b) => b.booking_id !== bookingId,
  );
  const wasFinished = finishedBookings.length !== data.finished.bookings.length;

  return {
    ...data,
    columns,
    finished: {
      count: wasFinished
        ? Math.max(0, data.finished.count - 1)
        : data.finished.count,
      bookings: finishedBookings,
    },
  };
}

function addToColumn(data, workflowId, card) {
  return {
    ...data,
    columns: data.columns.map((col) =>
      col.workflow.id !== workflowId
        ? col
        : {
            ...col,
            bookings: [...col.bookings, card].sort(byDeadline),
            count: col.count + 1,
          },
    ),
  };
}

function addToFinished(data, item) {
  return {
    ...data,
    finished: {
      count: data.finished.count + 1,
      bookings: [item, ...data.finished.bookings].slice(0, 10),
    },
  };
}

/* ---------------------------------- Mutasi ---------------------------------- */

// Dipanggil dengan { bookingId, workflowId } (workflowId null = selesai)
export function useMovePipelineStage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: moveBookingStage,

    // Kartu langsung pindah di layar tanpa menunggu server
    onMutate: async ({ bookingId, workflowId }) => {
      await queryClient.cancelQueries({ queryKey: PIPELINE_KEY });
      const previous = queryClient.getQueryData(PIPELINE_KEY);

      if (previous) {
        const name = findName(previous, bookingId);
        const base = removeBooking(previous, bookingId);

        queryClient.setQueryData(
          PIPELINE_KEY,
          workflowId === null
            ? addToFinished(base, {
                booking_id: bookingId,
                name,
                finished_at: new Date().toISOString(),
              })
            : addToColumn(base, workflowId, {
                booking_id: bookingId,
                workflow_booking_id: null,
                name,
                deadline: null,
                days_left: null,
                is_overdue: false,
              }),
        );
      }

      return { previous };
    },

    // Gagal -> kartu kembali ke kolom asal
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(PIPELINE_KEY, context.previous);
      }
    },

    // Berhasil -> ganti kartu sementara dengan kartu dari server
    // (deadline dan sisa hari tahap barunya)
    onSuccess: (result, { bookingId }) => {
      const current = queryClient.getQueryData(PIPELINE_KEY);
      if (!current) return;

      const base = removeBooking(current, bookingId);

      queryClient.setQueryData(
        PIPELINE_KEY,
        result.workflow
          ? addToColumn(base, result.workflow.id, result.card)
          : addToFinished(base, {
              booking_id: bookingId,
              name: result.card.name,
              finished_at: result.finished_at,
            }),
      );
    },

    // Status booking bisa berubah otomatis (COMPLETED / CONFIRMED), jadi
    // halaman lain yang menampilkannya ikut di-refresh
    onSettled: (_data, _error, { bookingId }) => {
      queryClient.invalidateQueries({ queryKey: PIPELINE_KEY });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
      queryClient.invalidateQueries({ queryKey: ["booking", bookingId] });
      queryClient.invalidateQueries({ queryKey: ["calendar"] });
    },
  });
}
