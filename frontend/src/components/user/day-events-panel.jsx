"use client";

// Taruh sebagai components/user/day-events-panel.jsx
// Detail tugas satu hari yang tampil LANGSUNG di bawah kalender (dipakai di HP, menggantikan modal).
// Isinya sama dengan modal (DayEventsContent). Tidak menampilkan apa pun kalau dayKey kosong.
//
// Props: dayKey, tasks, timeZone, onClose, panelRef (ref ke elemen panel, dipakai halaman untuk scroll)

import Button from "../button.jsx";
import { formatDayLabel } from "../../lib/format.js";
import DayEventsContent from "./day-events-content.jsx";

export const DAY_PANEL_ID = "day-events-panel";

export default function DayEventsPanel({
  dayKey,
  tasks = [],
  timeZone,
  onClose,
  panelRef,
}) {
  if (!dayKey) return null;
  const label = formatDayLabel(dayKey);

  return (
    <section
      id={DAY_PANEL_ID}
      ref={panelRef}
      tabIndex={-1}
      aria-label={label}
      className="flex scroll-mt-4 flex-col gap-3 rounded-2xl bg-primary p-4 outline-none"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg font-semibold text-secondary">{label}</h2>
        <div className="w-24 shrink-0">
          <Button type="button" secondary label="Tutup" onClick={onClose} />
        </div>
      </div>
      <div>
        <DayEventsContent tasks={tasks} timeZone={timeZone} />
      </div>
    </section>
  );
}
