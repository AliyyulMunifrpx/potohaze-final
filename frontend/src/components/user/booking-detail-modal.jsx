"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ResponsiveModal from "../responsive-modal.jsx";
import ConfirmModal from "../confirm-modal.jsx";
import DataTable from "../data-table.jsx";
import MetricCard from "../metric-card.jsx";
import QueryState from "../query-state.jsx";
import UniversalTag from "../tag.jsx";
import EditableField from "../editable-field.jsx";
import BookingRescheduleModal from "./booking-reschedule-modal.jsx";
import BookingChatModal from "./booking-chat-modal.jsx";
import BookingGallerySection from "./booking-gallery-section.jsx";
import BookingTrackingSection from "./booking-tracking-section.jsx";
import { invoicePath } from "../../features/user/invoice/utils.js";
import {
  PaymentsSection,
  ModalItemsSection,
  ChecklistSection,
  WorkflowSection,
} from "./booking-detail-sections.jsx";
import Button from "../button.jsx";
import notify from "../../lib/notify.js";
import { normalizeApiError } from "../../lib/api/errors.js";
import {
  formatDate,
  formatRupiah,
  formatBookingStatus,
  formatTimeRange,
} from "../../lib/format.js";
import { validatePeople, validateDp } from "../../lib/validate.js";
import {
  useBooking,
  useUpdateBooking,
  useDeleteBooking,
} from "../../features/user/booking/hooks.js";
import { useMe } from "../../features/auth/hooks.js";

const STATUS_OPTIONS = [
  "INQUIRY",
  "PENDING_DP",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
];

// Field yang bisa diedit di modal ini.
// number: true   -> dikirim sebagai angka
// optional: true -> kalau kosong tampil sebagai tautan "+ Tambah ..."
// multiline: true -> textarea dan selebar penuh
const FIELDS = [
  { key: "session_type", label: "Jenis Sesi" },
  {
    key: "number_of_people",
    label: "Jumlah Orang",
    number: true,
    validate: validatePeople,
  },
  { key: "university_or_agency", label: "Kampus / Instansi" },
  { key: "location", label: "Lokasi" },
  { key: "photographer_name", label: "Fotografer" },
  { key: "editor_name", label: "Editor" },
  {
    key: "dp_amount",
    label: "DP yang Diminta (Rp)",
    number: true,
    validate: validateDp,
    placeholder: "Contoh: 200000",
    format: (v) => formatRupiah(Number(v)),
  },
  { key: "note", label: "Catatan", multiline: true, optional: true },
];

const SELECT_CLASS =
  "rounded-full bg-primary px-3 py-2 text-sm text-secondary outline-none transition-colors focus:ring-1 focus:ring-accent disabled:opacity-50 enabled:cursor-pointer";

const toDraft = (booking) =>
  Object.fromEntries(
    FIELDS.map(({ key }) => [key, String(booking?.[key] ?? "")]),
  );

const EMPTY_DRAFT = toDraft({});

// "" -> null, field angka -> Number
const toPayloadValue = (field, raw) => {
  const text = String(raw ?? "").trim();
  if (text === "") return null;
  return field.number ? Number(text) : text;
};

function InfoItem({ label, children, className = "" }) {
  return (
    <div className={`flex min-w-0 flex-col gap-1 ${className}`}>
      <span className="text-xs text-secondary/60">{label}</span>
      <span className="break-words">{children || "-"}</span>
    </div>
  );
}

function SectionTitle({ children }) {
  return <h3 className="font-medium">{children}</h3>;
}

export default function BookingDetailModal({ open, onClose, bookingId }) {
  const router = useRouter();
  const { data: user } = useMe();
  const timezone = user?.timezone ?? "Asia/Jakarta";

  const {
    data: booking,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useBooking(open ? bookingId : null);

  const updateMutation = useUpdateBooking();
  const deleteMutation = useDeleteBooking();

  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [editing, setEditing] = useState(false);
  const [savingField, setSavingField] = useState(null); // simpan per-field
  const [savingAll, setSavingAll] = useState(false); // simpan semua (mode edit)
  const [savingStatus, setSavingStatus] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pendingCancel, setPendingCancel] = useState(false);
  const [cancelBecausePaid, setCancelBecausePaid] = useState(false);
  const [rescheduling, setRescheduling] = useState(false);
  const [chatting, setChatting] = useState(false);

  useEffect(() => {
    if (!open || !booking) return;

    setDraft(toDraft(booking));
    setEditing(false);
  }, [open, booking?.id]);

  useEffect(() => {
    if (!error || !open) return;

    const apiError = normalizeApiError(error);
    notify.error(apiError.message);
  }, [error, open]);

  const originalOf = (key) => String(booking?.[key] ?? "");

  const dirtyKeys = booking
    ? FIELDS.map((f) => f.key).filter((k) => (draft[k] ?? "") !== originalOf(k))
    : [];
  const hasChanges = dirtyKeys.length > 0;

  const handleChange = (key, value) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleCancelEdit = () => {
    setDraft(toDraft(booking));
    setEditing(false);
  };

  // Satu jalur simpan untuk per-field dan simpan semua.
  // Mengembalikan true kalau berhasil.
  const persist = async (keys) => {
    if (!booking || keys.length === 0) return false;

    const payload = {};

    for (const key of keys) {
      const field = FIELDS.find((f) => f.key === key);

      const invalid = field.validate?.(draft[key]);
      if (invalid) {
        notify.error(`${field.label}: ${invalid}`);
        return false;
      }

      const value = toPayloadValue(field, draft[key]);

      if (
        field.number &&
        value !== null &&
        (!Number.isInteger(value) || value < 1)
      ) {
        notify.error(`${field.label} harus berupa angka bulat minimal 1.`);
        return false;
      }

      payload[key] = value;
    }

    try {
      const updated = await updateMutation.mutateAsync({
        id: booking.id,
        payload,
      });

      const next = toDraft(updated ?? { ...booking, ...payload });
      setDraft((prev) => ({
        ...prev,
        ...Object.fromEntries(keys.map((k) => [k, next[k]])),
      }));

      notify.success(
        keys.length === 1
          ? `${FIELDS.find((f) => f.key === keys[0])?.label} berhasil disimpan.`
          : "Data booking berhasil disimpan.",
      );
      return true;
    } catch (error) {
      notify.error(normalizeApiError(error).message);
      return false;
    }
  };

  const handleSaveField = async (key) => {
    if (savingField || savingAll) return;

    setSavingField(key);
    try {
      await persist([key]);
    } finally {
      setSavingField(null);
    }
  };

  const handleSaveAll = async () => {
    if (savingAll || savingField || !hasChanges) return;

    setSavingAll(true);
    try {
      const ok = await persist(dirtyKeys);
      if (ok) setEditing(false);
    } finally {
      setSavingAll(false);
    }
  };

  const applyStatus = async (status) => {
    if (!booking) return;

    setSavingStatus(true);
    try {
      const updated = await updateMutation.mutateAsync({
        id: booking.id,
        payload: { status },
      });

      setPendingCancel(false);
      setCancelBecausePaid(false);

      // Server mengubah PENDING_DP / CONFIRMED langsung jadi COMPLETED kalau
      // semua tahap workflow sudah selesai. Jelaskan, supaya tidak dikira bug.
      if (updated?.status && updated.status !== status) {
        notify.success(
          `Semua tahap workflow sudah selesai, jadi status otomatis menjadi ${formatBookingStatus(updated.status)}.`,
        );
      } else {
        notify.success("Status booking berhasil diperbarui.");
      }
    } catch (error) {
      const apiError = normalizeApiError(error);
      notify.error(apiError.message);
    } finally {
      setSavingStatus(false);
    }
  };

  const handleStatusChange = (status) => {
    if (!booking || status === booking.status) return;

    // Membatalkan meminta konfirmasi, status lain langsung disimpan
    if (status === "CANCELLED") {
      setPendingCancel(true);
      return;
    }

    applyStatus(status);
  };

  const closeCancelConfirm = () => {
    setPendingCancel(false);
    setCancelBecausePaid(false);
  };

  const handleDelete = async () => {
    if (!booking) return;

    try {
      await deleteMutation.mutateAsync({ id: booking.id });

      setConfirmDelete(false);
      notify.success("Booking berhasil dihapus.");
      onClose?.();
    } catch (error) {
      if (normalizeApiError(error).code === "BOOKING_HAS_PAYMENTS") {
        setConfirmDelete(false);

        // Sudah dibatalkan tapi masih punya pembayaran: tidak ada jalan lain
        if (booking.status === "CANCELLED") {
          notify.error(
            "Booking ini sudah punya pembayaran sehingga tidak bisa dihapus.",
          );
          return;
        }

        // Tawarkan membatalkan sebagai gantinya
        setCancelBecausePaid(true);
        setPendingCancel(true);
        return;
      }

      const apiError = normalizeApiError(error);
      notify.error(apiError.message);
    }
  };

  const costColumns = [
    { header: "Nama", key: "name", align: "left", primary: true },
    { header: "Harga", render: (row) => formatRupiah(row.price) },
    { header: "Catatan", align: "left", render: (row) => row.note || "-" },
  ];

  const busy = savingAll || savingField !== null || savingStatus;

  return (
    <>
      <ResponsiveModal
        open={open}
        onClose={onClose}
        title="Detail Booking"
        size="lg"
      >
        <QueryState
          isLoading={isLoading}
          data={booking}
          onRetry={refetch}
          retrying={isFetching}
          message="Data booking tidak bisa dimuat."
        >
          {() => (
            <div
              className={
                "flex flex-col gap-4 " +
                (isFetching ? "opacity-60 transition-opacity" : "")
              }
            >
              {/* Informasi utama */}
              <div className="flex flex-col gap-3 rounded-xl border border-secondary/15 bg-surface p-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <h2 className="break-words text-lg font-medium">
                      {booking.name}
                    </h2>
                    <p className="mt-1 text-xs text-secondary/60">
                      Dibuat {formatDate(booking.created_at, timezone)}
                    </p>

                    <div className="mt-2 flex items-center gap-2">
                      <label
                        htmlFor="booking-status"
                        className="text-xs text-secondary/60"
                      >
                        Status
                      </label>
                      <select
                        id="booking-status"
                        value={booking.status}
                        disabled={busy}
                        onChange={(e) => handleStatusChange(e.target.value)}
                        className={SELECT_CLASS}
                      >
                        {STATUS_OPTIONS.map((status) => (
                          <option key={status} value={status}>
                            {formatBookingStatus(status)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <p className="mt-1 text-xs text-secondary/50">
                      Otomatis menjadi {formatBookingStatus("COMPLETED")} saat
                      semua tahap workflow selesai.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:justify-end">
                    {editing ? (
                      <>
                        <Button
                          type="button"
                          secondary
                          label="Batal"
                          disabled={savingAll}
                          onClick={handleCancelEdit}
                        />
                        <Button
                          type="button"
                          label={savingAll ? "Menyimpan..." : "Simpan"}
                          disabled={!hasChanges || savingAll}
                          onClick={handleSaveAll}
                        />
                      </>
                    ) : (
                      <>
                        <Button
                          type="button"
                          secondary
                          label="Reschedule"
                          disabled={busy}
                          onClick={() => setRescheduling(true)}
                        />
                        <Button
                          type="button"
                          secondary
                          label="Edit"
                          onClick={() => setEditing(true)}
                        />
                        <Button
                          type="button"
                          secondary
                          label="Hapus"
                          disabled={deleteMutation.isPending || busy}
                          onClick={() => setConfirmDelete(true)}
                        />
                      </>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <InfoItem label="WhatsApp">
                    {booking.whatsapp ? (
                      <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        {booking.whatsapp}
                        <button
                          type="button"
                          onClick={() => setChatting(true)}
                          className="cursor-pointer text-sm text-accent hover:underline"
                        >
                          Kirim chat
                        </button>
                      </span>
                    ) : null}
                  </InfoItem>
                  <InfoItem label="Asal Klien">
                    {booking.client_source}
                  </InfoItem>
                  <InfoItem label="Tanggal">
                    {booking.start_at
                      ? formatDate(booking.start_at, timezone)
                      : null}
                  </InfoItem>
                  <InfoItem label="Jam">
                    {formatTimeRange(
                      booking.start_at,
                      booking.end_at,
                      timezone,
                    )}
                  </InfoItem>
                  <InfoItem label="Deadline">
                    {booking.deadline
                      ? formatDate(booking.deadline, timezone)
                      : null}
                  </InfoItem>
                  <InfoItem label="Paket">
                    {booking.package_name
                      ? `${booking.package_name} (${formatRupiah(booking.package_price)})`
                      : null}
                  </InfoItem>

                  {FIELDS.map((field) => (
                    <EditableField
                      key={field.key}
                      label={field.label}
                      type={field.number ? "number" : "text"}
                      value={draft[field.key]}
                      originalValue={originalOf(field.key)}
                      editing={editing}
                      multiline={field.multiline}
                      optional={field.optional}
                      placeholder={field.placeholder}
                      format={field.format}
                      saving={savingField === field.key || savingAll}
                      onChange={(value) => handleChange(field.key, value)}
                      onSave={() => handleSaveField(field.key)}
                    />
                  ))}
                </div>
              </div>

              <WorkflowSection bookingId={booking.id} timezone={timezone} />

              <BookingTrackingSection bookingId={booking.id} />

              <BookingGallerySection
                bookingId={booking.id}
                clientName={booking.name}
                timezone={timezone}
              />

              {/* Keuangan */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <SectionTitle>Ringkasan Keuangan</SectionTitle>
                  <Button
                    type="button"
                    secondary
                    className="py-2"
                    label="Invoice"
                    onClick={() => router.push(invoicePath(booking.id))}
                  />
                </div>

                <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
                  <MetricCard
                    primary
                    name="Total Harga"
                    value={formatRupiah(booking.total_price)}
                  />
                  <MetricCard
                    name="Dibayar"
                    value={formatRupiah(booking.paid)}
                  />
                  <MetricCard
                    name={
                      booking.remaining < 0 ? "Kelebihan Bayar" : "Sisa Tagihan"
                    }
                    value={formatRupiah(Math.abs(booking.remaining ?? 0))}
                  />
                  <MetricCard
                    name="Keuntungan"
                    value={formatRupiah(booking.profit)}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-xl border border-secondary/15 bg-surface p-3 sm:grid-cols-3">
                  <InfoItem label="Status DP">
                    {booking.dp_amount == null ? (
                      "Belum ditentukan"
                    ) : (
                      <UniversalTag
                        {...(booking.dp_is_paid_off
                          ? { success: true }
                          : { warning: true })}
                      >
                        {booking.dp_is_paid_off
                          ? "Lunas"
                          : `Kurang ${formatRupiah(booking.dp_remaining)}`}
                      </UniversalTag>
                    )}
                  </InfoItem>
                  <InfoItem label="Sisa DP">
                    {formatRupiah(booking.remaining_dp)}
                  </InfoItem>
                  <InfoItem label="Sisa Cicilan">
                    {formatRupiah(booking.remaining_installment)}
                  </InfoItem>
                  <InfoItem label="Total Modal">
                    {formatRupiah(booking.total_modal)}
                  </InfoItem>
                  <InfoItem label="Harga Paket">
                    {formatRupiah(booking.package_price)}
                  </InfoItem>
                </div>
              </div>

              <PaymentsSection
                bookingId={booking.id}
                timezone={timezone}
                dpAmount={booking.dp_amount}
              />

              <ModalItemsSection bookingId={booking.id} />

              {/* Biaya tambahan */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <SectionTitle>Biaya Tambahan</SectionTitle>

                  <span className="text-xs text-secondary/60">
                    {booking.additional_costs?.length ?? 0} item
                  </span>
                </div>

                {!booking.additional_costs?.length ? (
                  <p className="py-8 text-center text-secondary/70">
                    Booking ini belum punya biaya tambahan.
                  </p>
                ) : (
                  <DataTable
                    accentHeader
                    columns={costColumns}
                    data={booking.additional_costs}
                    rowKey={(row) => row.id}
                  />
                )}
              </div>

              <ChecklistSection bookingId={booking.id} timezone={timezone} />
            </div>
          )}
        </QueryState>
      </ResponsiveModal>

      <ConfirmModal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Hapus booking?"
        message={`Yakin ingin menghapus booking ${booking?.name ?? ""}? Workflow, ceklis, dan modal booking ini ikut terhapus.`}
        confirmLabel="Hapus"
        busyLabel="Menghapus..."
        onConfirm={handleDelete}
      />

      <ConfirmModal
        open={pendingCancel}
        onClose={closeCancelConfirm}
        title="Batalkan booking?"
        message={`${
          cancelBecausePaid
            ? "Booking ini sudah punya pembayaran sehingga tidak bisa dihapus. "
            : ""
        }Status booking ${booking?.name ?? ""} akan diubah menjadi Dibatalkan. Booking yang dibatalkan tidak dihitung dalam kuota.`}
        confirmLabel="Batalkan Booking"
        busyLabel="Memproses..."
        onConfirm={() => applyStatus("CANCELLED")}
      />

      <BookingChatModal
        open={chatting}
        onClose={() => setChatting(false)}
        booking={booking}
      />

      <BookingRescheduleModal
        open={rescheduling}
        onClose={() => setRescheduling(false)}
        booking={booking}
        timezone={timezone}
      />
    </>
  );
}
