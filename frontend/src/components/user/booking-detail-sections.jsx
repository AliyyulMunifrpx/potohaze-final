"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { IoCheckmarkCircle, IoEllipseOutline } from "react-icons/io5";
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
            secondary
            label="Kuitansi"
            onClick={(e) => {
              e.stopPropagation();
              setReceipt({ open: true, bookingId, paymentId: row.id });
            }}
          />
          <Button
            type="button"
            secondary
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

  return (
    <section className="flex flex-col gap-2">
      <SectionHeader
        title="Modal"
        meta={data ? `${data.items.length} item` : undefined}
      />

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
                columns={modalColumns}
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
  );
}

/* -------------------------------- Ceklis -------------------------------- */

export function ChecklistSection({ bookingId, timezone }) {
  const { data, isLoading, isFetching, refetch } =
    useBookingChecklist(bookingId);

  return (
    <section className="flex flex-col gap-2">
      <SectionHeader
        title="Ceklis"
        meta={data ? `${data.summary.done}/${data.summary.total}` : undefined}
      />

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
                    {item.is_done ? (
                      <IoCheckmarkCircle
                        aria-hidden="true"
                        className="mt-0.5 shrink-0 text-xl text-accent"
                      />
                    ) : (
                      <IoEllipseOutline
                        aria-hidden="true"
                        className="mt-0.5 shrink-0 text-xl text-secondary/40"
                      />
                    )}

                    <div className="min-w-0 flex-1">
                      <p
                        className={
                          item.is_done ? "text-secondary/60 line-through" : ""
                        }
                      >
                        <span className="sr-only">
                          {item.is_done ? "Selesai: " : "Belum selesai: "}
                        </span>
                        {item.title}
                      </p>

                      {item.is_done && item.done_at && (
                        <p className="text-xs text-secondary/50">
                          Selesai {formatDate(item.done_at, timezone)}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          );
        }}
      </QueryState>
    </section>
  );
}

/* ----------------------------- Progres workflow ----------------------------- */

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
  const [selectedId, setSelectedId] = useState(null);

  const todayKey = dateKey(new Date().toISOString(), timezone);
  const finished = data ? data.filter((row) => row.finish_at).length : 0;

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
      render: (row) => row.workflow.name,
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
      render: (row) => (
        <Button secondary label="Atur" onClick={() => setSelectedId(row.id)} />
      ),
    },
  ];

  return (
    <section className="flex flex-col gap-2">
      <SectionHeader
        title="Progres Workflow"
        meta={data ? `${finished}/${data.length} selesai` : undefined}
      />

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
        timezone={timezone}
      />
    </section>
  );
}
