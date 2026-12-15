"use client";

import { useEffect, useState } from "react";
import TableSection from "../../../components/table-section.jsx";
import Button from "../../../components/button.jsx";
import ConfirmModal from "../../../components/confirm-modal.jsx";
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import {
  dateKey,
  formatDate,
  formatDateTime,
  formatDaysLeft,
} from "../../../lib/format.js";
import {
  useMovePipelineStage,
  usePipeline,
} from "../../../features/user/pipeline/hooks.js";
import UniversalTag from "./../../../components/tag";

const FINISHED_KEY = "finished"; // pengenal kolom "Selesai" saat drag

/* -------------------------------- Komponen kecil -------------------------------- */

function BoardColumn({
  title,
  count,
  hint,
  highlighted,
  onDragOver,
  onDragLeave,
  onDrop,
  children,
}) {
  return (
    <div
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={`flex w-72 shrink-0 flex-col gap-2 bg-surface p-2 ${
        highlighted ? "ring-2 ring-accent" : ""
      }`}
    >
      <div className="flex items-center justify-between px-1">
        <h3 className="truncate text-sm font-semibold">{title}</h3>
        <span className="rounded-full bg-primary px-2 py-0.5 text-xs">
          {count}
        </span>
      </div>
      {hint && <p className="px-1 text-xs text-secondary/60">{hint}</p>}
      <div className="flex min-h-24 flex-col gap-2">{children}</div>
    </div>
  );
}

const CARD =
  "flex flex-col gap-2 rounded-xl border border-secondary/15 bg-primary p-3";
const FINISH_BUTTON =
  "self-start rounded-full bg-surface px-3 py-1 text-xs text-secondary enabled:cursor-pointer enabled:hover:bg-secondary/10 disabled:cursor-not-allowed disabled:opacity-40";

function PipelineCard({
  card,
  timeZone,
  finishLabel,
  dragging,
  disabled,
  onDragStart,
  onDragEnd,
  onFinish,
}) {
  // terlambat = merah, hari ini = kuning, selain itu warna bawaan
  const tone = card.is_overdue
    ? { danger: true }
    : card.days_left === 0
      ? { warning: true }
      : {};

  return (
    <div
      draggable={!disabled}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className={`${CARD} cursor-grab ${dragging ? "opacity-40" : ""}`}
    >
      <p className="text-sm font-semibold">{card.name}</p>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        {card.days_left === null ? (
          <span className="text-secondary/60">Belum ada deadline</span>
        ) : (
          <UniversalTag {...tone}>
            {formatDaysLeft(card.days_left)}
          </UniversalTag>
        )}
      </div>

      {card.deadline && (
        <p className="text-xs text-secondary/60">
          {formatDateTime(card.deadline, timeZone)}
        </p>
      )}

      <button
        type="button"
        onClick={onFinish}
        disabled={disabled}
        className={FINISH_BUTTON}
      >
        {finishLabel}
      </button>
    </div>
  );
}

function FinishedCard({
  card,
  timeZone,
  dragging,
  disabled,
  onDragStart,
  onDragEnd,
}) {
  return (
    <div
      draggable={!disabled}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className={`${CARD} cursor-grab ${dragging ? "opacity-40" : ""}`}
    >
      <p className="text-sm font-semibold">{card.name}</p>
      <p className="text-xs text-secondary/60">
        Selesai {formatDate(card.finished_at, timeZone)}
      </p>
    </div>
  );
}

/* ----------------------------------- Halaman ----------------------------------- */

export default function PipelinePage() {
  const { data, isLoading, isFetching, error, refetch } = usePipeline();
  const { mutateAsync: move, isPending: isMoving } = useMovePipelineStage();

  const [filters, setFilters] = useState({
    workflow: "",
    from: "",
    to: "",
    search: "",
  });
  const setFilter = (name) => (value) =>
    setFilters((prev) => ({ ...prev, [name]: value }));

  const [dragId, setDragId] = useState(null); // booking_id yang sedang diseret
  const [overKey, setOverKey] = useState(null); // kolom yang sedang disorot
  // `bookingId` dll. tetap terisi saat konfirmasi menutup supaya isinya
  // tidak kosong di tengah animasi keluar.
  const [confirm, setConfirm] = useState({
    open: false,
    bookingId: null,
    workflowId: null,
    name: "",
    targetName: "",
  });

  useEffect(() => {
    if (!error) return;
    const apiError = normalizeApiError(error);
    notify.error(apiError.message);
  }, [error]);

  const timeZone = data?.timezone ?? "Asia/Jakarta";
  const columns = data?.columns ?? [];
  const lastOrder = Math.max(0, ...columns.map((c) => c.workflow.order));

  /* ---------------------------- Filter (di frontend) ---------------------------- */

  const filtersActive = Boolean(filters.search || filters.from || filters.to);

  // Nama cocok dengan pencarian, dan tanggalnya (deadline kartu, atau tanggal
  // selesai untuk kolom "Selesai") ada di rentang. Tanpa tanggal = tidak cocok
  // kalau filter tanggal aktif.
  const matches = (name, iso) => {
    if (
      filters.search &&
      !name.toLowerCase().includes(filters.search.toLowerCase())
    ) {
      return false;
    }
    if (filters.from || filters.to) {
      if (!iso) return false;
      const key = dateKey(iso, timeZone);
      if (filters.from && key < filters.from) return false;
      if (filters.to && key > filters.to) return false;
    }
    return true;
  };

  const visibleColumns = columns
    .filter((c) => !filters.workflow || c.workflow.id === filters.workflow)
    .map((c) => ({
      ...c,
      cards: c.bookings.filter((b) => matches(b.name, b.deadline)),
    }));

  const showFinished = !filters.workflow;
  const finishedCards = (data?.finished.bookings ?? []).filter((b) =>
    matches(b.name, b.finished_at),
  );

  /* ------------------------------- Memindah kartu ------------------------------- */

  // Posisi booking sekarang: kolom tahap (dengan order-nya) atau "Selesai"
  const findSource = (bookingId) => {
    for (const col of columns) {
      const card = col.bookings.find((b) => b.booking_id === bookingId);
      if (card) return { order: col.workflow.order, name: card.name };
    }
    const done = data?.finished.bookings.find(
      (b) => b.booking_id === bookingId,
    );
    return done ? { finished: true, name: done.name } : null;
  };

  const runMove = async (bookingId, workflowId) => {
    try {
      await move({ bookingId, workflowId });
      return true;
    } catch (err) {
      const apiError = normalizeApiError(err);
      notify.error(apiError.message);
      return false;
    }
  };

  // workflowId null = "Selesai"
  const requestMove = (bookingId, workflowId) => {
    if (isMoving || !data) return;

    const source = findSource(bookingId);
    if (!source) return;

    const target =
      workflowId === null
        ? null
        : columns.find((c) => c.workflow.id === workflowId);
    if (workflowId !== null && !target) return;

    // Kolom yang sama: tidak ada yang berubah
    if (workflowId === null && source.finished) return;
    if (target && !source.finished && target.workflow.order === source.order) {
      return;
    }

    // Mundur menghapus tanggal selesai tahap yang dibuka kembali,
    // jadi minta konfirmasi dulu
    const backward =
      source.finished || (target && target.workflow.order < source.order);

    if (backward) {
      setConfirm({
        open: true,
        bookingId,
        workflowId,
        name: source.name,
        targetName: target.workflow.name,
      });
      return;
    }

    runMove(bookingId, workflowId);
  };

  /* ----------------------------------- Drag & drop ----------------------------------- */

  const handleDragStart = (e, bookingId) => {
    e.dataTransfer.setData("text/plain", bookingId);
    e.dataTransfer.effectAllowed = "move";
    setDragId(bookingId);
  };

  const handleDragEnd = () => {
    setDragId(null);
    setOverKey(null);
  };

  const columnDropProps = (key, workflowId) => ({
    highlighted: dragId !== null && overKey === key,
    onDragOver: (e) => {
      e.preventDefault(); // wajib supaya boleh di-drop
      e.dataTransfer.dropEffect = "move";
      setOverKey(key);
    },
    onDragLeave: (e) => {
      // abaikan saat hanya pindah ke elemen anak di dalam kolom yang sama
      if (!e.currentTarget.contains(e.relatedTarget)) setOverKey(null);
    },
    onDrop: (e) => {
      e.preventDefault();
      const bookingId = e.dataTransfer.getData("text/plain") || dragId;
      handleDragEnd();
      if (bookingId) requestMove(bookingId, workflowId);
    },
  });

  /* ------------------------------------ Tampilan ------------------------------------ */

  return (
    <div className="flex min-h-full w-full flex-col gap-2 bg-surface">
      <TableSection
        filters={[
          {
            type: "select",
            name: "workflow",
            value: filters.workflow,
            onChange: setFilter("workflow"),
            placeholder: "Semua Tahap",
            options: columns.map((c) => ({
              value: c.workflow.id,
              label: c.workflow.name,
            })),
          },
          {
            type: "date",
            name: "from",
            label: "Deadline dari",
            value: filters.from,
            onChange: setFilter("from"),
            max: filters.to,
          },
          {
            type: "date",
            name: "to",
            label: "Sampai",
            value: filters.to,
            onChange: setFilter("to"),
            min: filters.from,
          },
        ]}
        search={{
          value: filters.search,
          onChange: setFilter("search"),
          placeholder: "cari nama pembooking ....",
        }}
      >
        {isLoading ? (
          <div className="flex gap-2 overflow-x-auto" aria-busy="true">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-72 w-72 shrink-0 animate-pulse bg-secondary/10"
              />
            ))}
          </div>
        ) : !data ? (
          <div className="flex flex-col items-center gap-4 py-10">
            <p className="text-secondary/70">
              Data pipeline tidak bisa dimuat.
            </p>
            <div className="w-full max-w-xs">
              <Button
                type="button"
                label="Coba Lagi"
                disabled={isFetching}
                onClick={() => refetch()}
              />
            </div>
          </div>
        ) : columns.length === 0 ? (
          <p className="py-10 text-center text-secondary/70">
            Belum ada tahap workflow. Tambahkan tahap workflow dulu supaya
            booking bisa masuk ke papan ini.
          </p>
        ) : (
          <div className="flex items-start gap-2 overflow-x-auto pb-2">
            {visibleColumns.map((col) => (
              <BoardColumn
                key={col.workflow.id}
                title={col.workflow.name}
                count={filtersActive ? col.cards.length : col.count}
                {...columnDropProps(col.workflow.id, col.workflow.id)}
              >
                {col.cards.length === 0 && (
                  <p className="px-1 py-4 text-center text-xs text-secondary/50">
                    Kosong
                  </p>
                )}
                {col.cards.map((card) => (
                  <PipelineCard
                    key={card.booking_id}
                    card={card}
                    timeZone={timeZone}
                    // kolom tahap terakhir: "Selesai", lainnya melewati sisa tahap
                    finishLabel={
                      col.workflow.order === lastOrder
                        ? "Selesai"
                        : "Langsung selesai"
                    }
                    dragging={dragId === card.booking_id}
                    disabled={isMoving}
                    onDragStart={(e) => handleDragStart(e, card.booking_id)}
                    onDragEnd={handleDragEnd}
                    onFinish={() => requestMove(card.booking_id, null)}
                  />
                ))}
              </BoardColumn>
            ))}

            {showFinished && (
              <BoardColumn
                title="Selesai"
                count={
                  filtersActive ? finishedCards.length : data.finished.count
                }
                hint="10 terbaru, 7 hari terakhir"
                {...columnDropProps(FINISHED_KEY, null)}
              >
                {finishedCards.length === 0 && (
                  <p className="px-1 py-4 text-center text-xs text-secondary/50">
                    Kosong
                  </p>
                )}
                {finishedCards.map((card) => (
                  <FinishedCard
                    key={card.booking_id}
                    card={card}
                    timeZone={timeZone}
                    dragging={dragId === card.booking_id}
                    disabled={isMoving}
                    onDragStart={(e) => handleDragStart(e, card.booking_id)}
                    onDragEnd={handleDragEnd}
                  />
                ))}
              </BoardColumn>
            )}
          </div>
        )}
      </TableSection>

      <ConfirmModal
        open={confirm.open}
        onClose={() => setConfirm((c) => ({ ...c, open: false }))}
        title="Pindahkan ke Tahap Sebelumnya"
        message={`Pindahkan "${confirm.name}" ke "${confirm.targetName}"? Tanggal selesai tahap yang dibuka kembali akan dihapus.`}
        confirmLabel="Pindahkan"
        busyLabel="Memindahkan..."
        onConfirm={async () => {
          const ok = await runMove(confirm.bookingId, confirm.workflowId);
          if (ok) setConfirm((c) => ({ ...c, open: false }));
        }}
      />
    </div>
  );
}
