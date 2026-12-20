"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  IoCheckmarkCircle,
  IoChevronDown,
  IoChevronUp,
  IoEllipseOutline,
} from "react-icons/io5";
import DataTable from "../data-table.jsx";
import QueryState from "../query-state.jsx";
import UniversalTag from "../tag.jsx";
import Button from "../button.jsx";
import BookingWorkflowModal from "./booking-workflow-modal.jsx";
import BookingPaymentModal from "./booking-payment-modal.jsx";
import { receiptPath } from "../../features/user/receipt/utils.js";
import { dateKey, formatDate, formatRupiah } from "../../lib/format.js";
import {
  useBookingPayments,
  useBookingModalItems,
  useBookingChecklist,
  useBookingWorkflows,
} from "../../features/user/booking/hooks.js";
import ReceiptModal from "./receipt-modal.jsx";
import BookingAddItemModal from "./booking-add-item-modal.jsx";
import ConfirmModal from "../confirm-modal.jsx";
import BookingEditItemModal from "./booking-edit-item-modal.jsx";
import { useDeleteBookingModalItem } from "../../features/user/booking/modal/hooks.js";
import { normalizeApiError } from "../../lib/api/errors.js";
import {
  useDeleteBookingChecklistItem,
  useUpdateBookingChecklistItem,
} from "../../features/user/booking/checklist/hooks.js";
import {
  useDeleteWorkflowStep,
  useReorderWorkflowSteps,
} from "../../features/user/booking/workflow/hooks.js";

const PAYMENT_TYPE = { DP: "DP", INSTALLMENT: "Cicilan" };

function SectionHeader({ title, meta, action }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h3 className="font-medium">{title}</h3>

      <div className="flex items-center gap-3">
        {meta && <span className="text-xs text-secondary/60">{meta}</span>}
        {action}
      </div>
    </div>
  );
}

function SectionSkeleton() {
  return (
    <div className="flex flex-col gap-2" aria-busy="true">
      <div className="h-10 animate-pulse rounded-xl bg-secondary/10" />
      <div className="h-10 animate-pulse rounded-xl bg-secondary/10" />
    </div>
  );
}

function Empty({ children }) {
  return <p className="py-8 text-center text-secondary/70">{children}</p>;
}

/* ------------------------------ Pembayaran ------------------------------ */
export function PaymentsSection({ bookingId, timezone, dpAmount }) {
  const { data, isLoading, isFetching, refetch } =
    useBookingPayments(bookingId);

  // payment = null -> catat baru. Objeknya disimpan supaya isi modal tidak
  // berkedip selama animasi tutup (mis. setelah hapus + refetch).
  const [form, setForm] = useState({ open: false, payment: null });
  const [receipt, setReceipt] = useState({
    open: false,
    bookingId: null,
    paymentId: null,
  });

  const openCreate = () => setForm({ open: true, payment: null });
  const openEdit = (payment) => setForm({ open: true, payment });
  const closeForm = () => setForm((prev) => ({ ...prev, open: false }));

  const columns = [
    { header: "No", key: "payment_no", className: "w-16" },
    {
      header: "Tanggal",
      align: "left",
      render: (row) => formatDate(row.payment_at, timezone),
    },
    {
      header: "Tipe",
      render: (row) => PAYMENT_TYPE[row.type] ?? row.type,
    },
    {
      header: "Jumlah",
      primary: true,
      render: (row) => formatRupiah(row.paid),
    },
    { header: "Catatan", align: "left", render: (row) => row.note || "-" },
    {
      header: "Aksi",
      actions: true,
      render: (row) => (
        <div
          className="flex items-center gap-2"
          onClick={(e) => e.stopPropagation()}
        >
          <Button
            type="button"
            className="p-2"
            label="Kuitansi"
            onClick={(e) => {
              e.stopPropagation();
              setReceipt({ open: true, bookingId, paymentId: row.id });
            }}
          />
          <Button
            type="button"
            secondary
            className=" p-2"
            label="Ubah"
            onClick={(e) => {
              e.stopPropagation();
              openEdit(row);
            }}
          />
        </div>
      ),
    },
  ];

  return (
    <section className="flex flex-col gap-2">
      <SectionHeader
        title="Pembayaran"
        meta={data ? `${data.payments.length} pembayaran` : undefined}
        action={
          <Button
            type="button"
            className="py-2"
            label="+ Pembayaran"
            disabled={!data}
            onClick={openCreate}
          />
        }
      />

      <QueryState
        isLoading={isLoading}
        data={data}
        onRetry={refetch}
        retrying={isFetching}
        message="Data pembayaran tidak bisa dimuat."
        skeleton={<SectionSkeleton />}
      >
        {(data) =>
          data.payments.length === 0 ? (
            <Empty>Belum ada pembayaran.</Empty>
          ) : (
            <>
              <DataTable
                accentHeader
                columns={columns}
                data={data.payments}
                rowKey={(row) => row.id}
              />
              <p className="text-right text-xs text-secondary/60">
                Dibayar {formatRupiah(data.summary.paid)} dari{" "}
                {formatRupiah(data.summary.total_price)}
              </p>
            </>
          )
        }
      </QueryState>

      <BookingPaymentModal
        open={form.open}
        onClose={closeForm}
        bookingId={bookingId}
        payment={form.payment}
        summary={data?.summary}
        dpAmount={dpAmount}
        timezone={timezone}
      />
      <ReceiptModal
        open={receipt.open}
        onClose={() => setReceipt((r) => ({ ...r, open: false }))}
        bookingId={receipt.bookingId}
        paymentId={receipt.paymentId}
      />
    </section>
  );
}
/* --------------------------- Modal (biaya produksi) --------------------------- */

const modalColumns = [
  { header: "Nama", key: "name", align: "left", primary: true },
  { header: "Jumlah", render: (row) => formatRupiah(row.amount) },
];

export function ModalItemsSection({ bookingId }) {
  const { data, isLoading, isFetching, refetch } =
    useBookingModalItems(bookingId);
  const deleteMutation = useDeleteBookingModalItem();

  const [adding, setAdding] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deletingItem, setDeletingItem] = useState(null);

  const handleDelete = async () => {
    if (!deletingItem) return;

    try {
      await deleteMutation.mutateAsync({
        bookingId,
        itemId: deletingItem.id,
      });

      setDeletingItem(null);
      notify.success("Item modal berhasil dihapus.");
    } catch (error) {
      const apiError = normalizeApiError(error);
      notify.error(apiError.message);
    }
  };

  const columns = [
    ...modalColumns,
    {
      header: "Aksi",
      render: (row) => (
        <span className="flex items-center justify-end gap-3">
          <Button
            label={"Ubah"}
            type="button"
            onClick={() => setEditingItem(row)}
            className="p-2 "
          >
            Ubah
          </Button>
          <Button
            type="button"
            label={"Hapus"}
            cancel
            onClick={() => setDeletingItem(row)}
            className=" p-2"
          >
            Hapus
          </Button>
        </span>
      ),
    },
  ];

  return (
    <>
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-medium">Modal</h3>

          <div className="flex items-center gap-3">
            {data && (
              <span className="text-xs text-secondary/60">
                {data.items.length} item
              </span>
            )}
            <Button
              type="button"
              className="py-2"
              label="+ Tambah"
              onClick={() => setAdding(true)}
            />
          </div>
        </div>

        <QueryState
          isLoading={isLoading}
          data={data}
          onRetry={refetch}
          retrying={isFetching}
          message="Data modal tidak bisa dimuat."
          skeleton={<SectionSkeleton />}
        >
          {(data) =>
            data.items.length === 0 ? (
              <Empty>Belum ada modal tercatat.</Empty>
            ) : (
              <>
                <DataTable
                  accentHeader
                  columns={columns}
                  data={data.items}
                  rowKey={(row) => row.id}
                />
                <p className="text-right text-xs text-secondary/60">
                  Total modal {formatRupiah(data.summary.total_modal)}
                </p>
              </>
            )
          }
        </QueryState>
      </section>

      <BookingAddItemModal
        kind="modal"
        open={adding}
        onClose={() => setAdding(false)}
        bookingId={bookingId}
        existing={(data?.items ?? []).map((item) => item.name)}
        onSuccess={() => {
          setAdding(false);
          refetch();
        }}
      />

      <BookingEditItemModal
        kind="modal"
        open={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        bookingId={bookingId}
        item={editingItem}
      />

      <ConfirmModal
        open={Boolean(deletingItem)}
        onClose={() => setDeletingItem(null)}
        title="Hapus item modal?"
        message={`Yakin ingin menghapus ${deletingItem?.name ?? ""} (${formatRupiah(deletingItem?.amount ?? 0)}) dari modal booking ini? Total modal dan keuntungan akan dihitung ulang.`}
        confirmLabel="Hapus"
        busyLabel="Menghapus..."
        onConfirm={handleDelete}
      />
    </>
  );
}
/* -------------------------------- Ceklis -------------------------------- */

export function ChecklistSection({ bookingId, timezone }) {
  const { data, isLoading, isFetching, refetch } =
    useBookingChecklist(bookingId);
  const updateMutation = useUpdateBookingChecklistItem();
  const deleteMutation = useDeleteBookingChecklistItem();

  const [adding, setAdding] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deletingItem, setDeletingItem] = useState(null);
  const [pendingIds, setPendingIds] = useState(() => new Set()); // centang yang sedang dikirim

  const setPending = (id, on) =>
    setPendingIds((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  const handleToggle = async (item) => {
    if (pendingIds.has(item.id)) return;

    setPending(item.id, true);
    try {
      await updateMutation.mutateAsync({
        bookingId,
        itemId: item.id,
        body: { is_done: !item.is_done },
      });
    } catch (error) {
      // Tampilan sudah dikembalikan oleh hook
      const apiError = normalizeApiError(error);
      notify.error(apiError.message);
    } finally {
      setPending(item.id, false);
    }
  };

  const handleDelete = async () => {
    if (!deletingItem) return;

    try {
      await deleteMutation.mutateAsync({
        bookingId,
        itemId: deletingItem.id,
      });

      setDeletingItem(null);
      notify.success("Item ceklis berhasil dihapus.");
    } catch (error) {
      const apiError = normalizeApiError(error);
      notify.error(apiError.message);
    }
  };

  return (
    <>
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-medium">Ceklis</h3>

          <div className="flex items-center gap-3">
            {data && (
              <span className="text-xs text-secondary/60">
                {data.summary.done}/{data.summary.total}
              </span>
            )}
            <Button
              type="button"
              className="py-2"
              label="+ Tambah"
              onClick={() => setAdding(true)}
            />
          </div>
        </div>

        <QueryState
          isLoading={isLoading}
          data={data}
          onRetry={refetch}
          retrying={isFetching}
          message="Data ceklis tidak bisa dimuat."
          skeleton={<SectionSkeleton />}
        >
          {(data) => {
            if (data.items.length === 0) {
              return <Empty>Booking ini belum punya ceklis.</Empty>;
            }

            const { total, done } = data.summary;
            const percent = total ? Math.round((done / total) * 100) : 0;

            return (
              <div className="flex flex-col gap-3 rounded-xl border border-secondary/15 bg-surface p-3">
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs text-secondary/60">
                    <span>
                      {done} dari {total} selesai
                    </span>
                    <span>{percent}%</span>
                  </div>
                  <div
                    role="progressbar"
                    aria-valuenow={percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-1.5 overflow-hidden rounded-full bg-secondary/10"
                  >
                    <div
                      className="h-full rounded-full bg-accent transition-[width] duration-500"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>

                <ul className="flex flex-col gap-2">
                  {data.items.map((item) => (
                    <li key={item.id} className="flex items-start gap-2">
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={item.is_done}
                        aria-label={item.title}
                        disabled={pendingIds.has(item.id)}
                        onClick={() => handleToggle(item)}
                        className="mt-0.5 shrink-0 cursor-pointer disabled:cursor-wait disabled:opacity-60"
                      >
                        {item.is_done ? (
                          <IoCheckmarkCircle
                            aria-hidden="true"
                            className="text-xl text-accent"
                          />
                        ) : (
                          <IoEllipseOutline
                            aria-hidden="true"
                            className="text-xl text-secondary/40"
                          />
                        )}
                      </button>

                      <div className="min-w-0 flex-1">
                        <p
                          className={
                            item.is_done ? "text-secondary/60 line-through" : ""
                          }
                        >
                          {item.title}
                        </p>

                        {item.is_done && item.done_at && (
                          <p className="text-xs text-secondary/50">
                            Selesai {formatDate(item.done_at, timezone)}
                          </p>
                        )}
                      </div>

                      <span className="flex shrink-0 items-center gap-3">
                        <Button
                          type="button"
                          onClick={() => setEditingItem(item)}
                          label={"Ubah"}
                          className="p-2"
                        >
                          Ubah
                        </Button>
                        <Button
                          type="button"
                          onClick={() => setDeletingItem(item)}
                          label={"Hapus"}
                          cancel
                          className="p-2"
                        >
                          Hapus
                        </Button>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          }}
        </QueryState>
      </section>

      <BookingAddItemModal
        kind="checklist"
        open={adding}
        onClose={() => setAdding(false)}
        bookingId={bookingId}
        existing={(data?.items ?? []).map((item) => item.title)}
        onSuccess={() => {
          setAdding(false);
          refetch();
        }}
      />

      <BookingEditItemModal
        kind="checklist"
        open={Boolean(editingItem)}
        onClose={() => setEditingItem(null)}
        bookingId={bookingId}
        item={editingItem}
      />

      <ConfirmModal
        open={Boolean(deletingItem)}
        onClose={() => setDeletingItem(null)}
        title="Hapus item ceklis?"
        message={`Yakin ingin menghapus ${deletingItem?.title ?? ""} dari ceklis booking ini? Template tidak terpengaruh.`}
        confirmLabel="Hapus"
        busyLabel="Menghapus..."
        onConfirm={handleDelete}
      />
    </>
  );
}

/* ----------------------------- Progres workflow ----------------------------- */
const ICON_BUTTON =
  "rounded-full bg-surface p-2 enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-40";

// Selesai = finish_at terisi. Selain itu dilihat dari deadline (per tanggal
// di zona waktu user, bukan per jam).
function stageStatus(row, todayKey, timezone) {
  if (row.finish_at) return { tone: { success: true }, label: "Selesai" };
  if (!row.deadline) return { tone: {}, label: "Belum selesai" };

  const key = dateKey(row.deadline, timezone);
  if (key < todayKey) return { tone: { danger: true }, label: "Terlambat" };
  if (key === todayKey) return { tone: { warning: true }, label: "Hari ini" };

  return { tone: {}, label: "Belum selesai" };
}

export function WorkflowSection({ bookingId, timezone }) {
  const { data, isLoading, isFetching, refetch } =
    useBookingWorkflows(bookingId);
  const reorderMutation = useReorderWorkflowSteps();
  const deleteMutation = useDeleteWorkflowStep();

  const [selectedId, setSelectedId] = useState(null);
  const [adding, setAdding] = useState(false);
  const [renamingStep, setRenamingStep] = useState(null);
  const [deletingStep, setDeletingStep] = useState(null);

  const todayKey = dateKey(new Date().toISOString(), timezone);
  const finished = data ? data.filter((row) => row.finish_at).length : 0;

  const handleMove = async (index, direction) => {
    const steps = data ?? [];
    const target = index + direction;
    if (target < 0 || target >= steps.length) return;

    // Server minta SEMUA id dalam urutan baru
    const ids = steps.map((row) => row.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];

    try {
      await reorderMutation.mutateAsync({ bookingId, ids });
    } catch (error) {
      const apiError = normalizeApiError(error);
      notify.error(apiError.message);
    }
  };

  const handleDelete = async () => {
    if (!deletingStep) return;

    try {
      await deleteMutation.mutateAsync({
        bookingId,
        stepId: deletingStep.id,
      });

      setDeletingStep(null);
      notify.success("Tahap berhasil dihapus.");
    } catch (error) {
      const apiError = normalizeApiError(error);
      notify.error(apiError.message);
    }
  };

  const columns = [
    {
      header: "No",
      render: (_, i) => i + 1,
      className: "w-12",
      hideOnMobile: true,
    },
    {
      header: "Tahap",
      align: "left",
      primary: true, // judul card di mobile
      // row.workflow null untuk tahap custom, jadi pakai row.name
      render: (row) => (
        <span className="flex flex-wrap items-center gap-2">
          {row.name}
          {row.is_custom && <UniversalTag info>Custom</UniversalTag>}
        </span>
      ),
    },
    {
      header: "Deadline",
      render: (row) =>
        row.deadline ? formatDate(row.deadline, timezone) : "-",
    },
    {
      header: "Selesai",
      render: (row) =>
        row.finish_at ? formatDate(row.finish_at, timezone) : "-",
    },
    {
      header: "Status",
      render: (row) => {
        const { tone, label } = stageStatus(row, todayKey, timezone);
        return <UniversalTag {...tone}>{label}</UniversalTag>;
      },
    },
    {
      header: "Aksi",
      actions: true,
      render: (row, i) => (
        <span className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            aria-label="Naikkan tahap"
            disabled={reorderMutation.isPending || i === 0}
            onClick={() => handleMove(i, -1)}
            className={ICON_BUTTON}
          >
            <IoChevronUp className="text-lg" />
          </button>
          <button
            type="button"
            aria-label="Turunkan tahap"
            disabled={
              reorderMutation.isPending || i === (data?.length ?? 0) - 1
            }
            onClick={() => handleMove(i, 1)}
            className={ICON_BUTTON}
          >
            <IoChevronDown className="text-lg" />
          </button>
          <Button
            secondary
            label="Atur"
            className="p-2"
            onClick={() => setSelectedId(row.id)}
          />
          <Button
            type="button"
            onClick={() => setRenamingStep(row)}
            label={"Nama"}
            className="p-2"
          >
            Nama
          </Button>
          <Button
            type="button"
            onClick={() => setDeletingStep(row)}
            cancel
            className="p-2"
            label={"Hapus"}
          >
            Hapus
          </Button>
        </span>
      ),
    },
  ];

  return (
    <>
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-medium">Progres Workflow</h3>

          <div className="flex items-center gap-3">
            {data && (
              <span className="text-xs text-secondary/60">
                {finished}/{data.length} selesai
              </span>
            )}
            <Button
              type="button"
              className="py-2"
              label="+ Tambah"
              onClick={() => setAdding(true)}
            />
          </div>
        </div>

        <QueryState
          isLoading={isLoading}
          data={data}
          onRetry={refetch}
          retrying={isFetching}
          message="Data workflow tidak bisa dimuat."
          skeleton={<SectionSkeleton />}
        >
          {(data) =>
            data.length === 0 ? (
              <Empty>Booking ini belum punya tahap workflow.</Empty>
            ) : (
              <DataTable
                accentHeader
                columns={columns}
                data={data}
                rowKey={(row) => row.id}
              />
            )
          }
        </QueryState>

        <BookingWorkflowModal
          open={selectedId !== null}
          onClose={() => setSelectedId(null)}
          bookingId={bookingId}
          stage={data?.find((row) => row.id === selectedId) ?? null}
          stages={data}
          timezone={timezone}
        />
      </section>

      <BookingAddItemModal
        kind="workflow"
        open={adding}
        onClose={() => setAdding(false)}
        bookingId={bookingId}
        timezone={timezone}
      />

      <BookingEditItemModal
        kind="workflow"
        open={Boolean(renamingStep)}
        onClose={() => setRenamingStep(null)}
        bookingId={bookingId}
        item={renamingStep}
      />

      <ConfirmModal
        open={Boolean(deletingStep)}
        onClose={() => setDeletingStep(null)}
        title="Hapus tahap?"
        message={`Tahap ${deletingStep?.name ?? ""} dihapus dari booking ini saja${
          deletingStep?.is_custom
            ? "."
            : " dan tidak bisa dikembalikan (bisa ditambahkan lagi sebagai tahap custom)."
        } Status booking bisa ikut berubah kalau semua tahap yang tersisa sudah selesai.`}
        confirmLabel="Hapus"
        busyLabel="Menghapus..."
        onConfirm={handleDelete}
      />
    </>
  );
}
