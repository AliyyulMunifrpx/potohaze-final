import { formatDate } from "../../../lib/format.js";

// Teks satu tahap di halaman klien. status dari server: DONE | IN_PROGRESS | PENDING.
export function stepInfo(step, timeZone) {
  const target = step.deadline
    ? `Target ${formatDate(step.deadline, timeZone)}`
    : "";

  switch (step.status) {
    case "DONE":
      return {
        label: "Selesai",
        detail: step.finish_at ? formatDate(step.finish_at, timeZone) : "",
      };
    case "IN_PROGRESS":
      return { label: "Sedang dikerjakan", detail: target };
    case "PENDING":
      return { label: "Belum dimulai", detail: target };
    default:
      return { label: step.status ?? "-", detail: target };
  }
}

// URL yang dibagikan ke klien. Dibuat di frontend: `${origin}/track/${token}`.
export const trackingUrl = (origin, token) =>
  `${String(origin ?? "").replace(/\/+$/, "")}/track/${token}`;
