"use client";

// Taruh sebagai components/user/day-events-modal.jsx (menggantikan yang lama; props sama)
// Detail tugas satu hari sebagai modal: dipakai di layar besar. Di HP halaman kalender memakai DayEventsPanel.

import ResponsiveModal from "../responsive-modal.jsx";
import { formatDayLabel } from "../../lib/format.js";
import DayEventsContent from "./day-events-content.jsx";

export default function DayEventsModal({
  open,
  onClose,
  dayKey,
  tasks = [],
  timeZone,
}) {
  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title={dayKey ? formatDayLabel(dayKey) : ""}
    >
      <DayEventsContent tasks={tasks} timeZone={timeZone} />
    </ResponsiveModal>
  );
}
