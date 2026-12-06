import { formatTime, formatTimeRange } from "../../../lib/format.js";
import ListRow, { RowList } from "./list-row.jsx";

// Satu tugas -> teks judul, keterangan, dan apakah sudah lewat deadline
// 1. describe menerima `now` dan tidak memanggil Date.now()
function describe(task, timeZone, now) {
  if (task.type === "SESSION") {
    const checklist =
      task.checklist_remaining > 0
        ? `${task.checklist_remaining} belum ceklis`
        : "ceklis lengkap";

    return {
      title: `Sesi pemotretan | ${task.name}`,
      subtitle: `pukul ${formatTimeRange(task.start_at, task.end_at, timeZone)} - ${task.location} - ${checklist}`,
      overdue: false,
    };
  }

  // WORKFLOW
  const overdue = new Date(task.deadline).getTime() < new Date(now).getTime();

  return {
    title: `${task.workflow} | ${task.name}`,
    subtitle: `${overdue ? "lewat deadline" : "deadline"} pukul ${formatTime(task.deadline, timeZone)} - ${task.location}`,
    overdue,
  };
}

// 2. komponen menerima prop `now` dan meneruskannya
export default function TasksToday({ tasks, timeZone, now, limit = 3 }) {
  const items = (tasks?.items ?? []).slice(0, limit);

  return (
    <RowList isEmpty={items.length === 0} emptyText="Tidak ada tugas hari ini">
      {items.map((task, i) => {
        const { title, subtitle, overdue } = describe(task, timeZone, now);

        return (
          <ListRow
            key={`${task.type}-${task.workflow_booking_id ?? task.booking_id}`}
            href={`/booking/${task.booking_id}`}
            number={i + 1}
            first={i === 0}
            title={title}
            subtitle={subtitle}
            subtitleClassName={overdue ? "text-destructive" : undefined}
          />
        );
      })}
    </RowList>
  );
}
