"use client";

import { useEffect, useState } from "react";
import ResponsiveModal from "../responsive-modal.jsx";
import ConfirmModal from "../confirm-modal.jsx";
import DataTable from "../data-table.jsx";
import MetricCard from "../metric-card.jsx";
import BookingStatusTag from "../booking-status-tag.jsx";
import QueryState from "../query-state.jsx";
import EditableField, { INPUT_CLASS } from "../editable-field.jsx";
import Button from "../button.jsx";
import notify from "../../lib/notify.js";
import { normalizeApiError } from "../../lib/api/errors.js";
import { formatDate, formatRupiah, whatsappUrl } from "../../lib/format.js";
import {
  useCustomer,
  useUpdateCustomer,
  useDeleteCustomer,
} from "../../features/user/customer/hooks.js";
import { useMe } from "../../features/auth/hooks.js";
import { FaWhatsapp } from "react-icons/fa";
import { useRenderCustomerChatTemplate } from "../../features/user/chat-template/hooks.js";

// optional: true -> kalau kosong, tampil sebagai tautan "+ Tambah ..."
// multiline: true -> textarea dan selebar penuh
const EDITABLE_FIELDS = [
  { key: "name", label: "Nama" },
  { key: "whatsapp", label: "WhatsApp" },
  { key: "email", label: "Email" },
  {
    key: "instagram",
    label: "Instagram",
    format: (v) => `@${String(v).replace(/^@/, "")}`,
  },
  { key: "source", label: "Asal Klien" },
  { key: "organization", label: "Instansi" },
  { key: "address", label: "Alamat", multiline: true },
  { key: "note", label: "Catatan", multiline: true, optional: true },
];

const EMPTY_DRAFT = {
  name: "",
  whatsapp: "",
  email: "",
  instagram: "",
  source: "",
  organization: "",
  address: "",
  note: "",
};

function toDraft(customer) {
  return Object.fromEntries(
    EDITABLE_FIELDS.map(({ key }) => [key, customer?.[key] ?? ""]),
  );
}

function SectionTitle({ children }) {
  return <h3 className="font-medium">{children}</h3>;
}

export default function CustomerDetailModal({
  open,
  onClose,
  customerId,
  chatId,
}) {
  const { data: user } = useMe();
  const timezone = user?.timezone ?? "Asia/Jakarta";
  const {
    data: customer,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useCustomer(open ? customerId : null);
  const updateMutation = useUpdateCustomer();
  const deleteMutation = useDeleteCustomer();

  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [editing, setEditing] = useState(false);
  const [savingField, setSavingField] = useState(null); // simpan per-field
  const [savingAll, setSavingAll] = useState(false); // simpan semua (mode edit)
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmForceDelete, setConfirmForceDelete] = useState(false);

  useEffect(() => {
    if (!open || !customer) return;

    setDraft(toDraft(customer));
    setEditing(false);
  }, [open, customer?.id]);

  useEffect(() => {
    if (!error || !open) return;

    const apiError = normalizeApiError(error);
    notify.error(apiError.message);
  }, [error, open]);

  const stats = customer?.stats;

  // Tombol tagih hanya aktif kalau total tagihan > 0.
  // Number() dipakai karena API bisa mengirim nominal sebagai string.
  // Kalau mau cek sisa tagihan saja, ganti jadi:
  // Number(stats?.total_billed ?? 0) - Number(stats?.total_paid ?? 0) > 0
  const canCollect = Number(stats?.total_billed ?? 0) > 0;

  const dirtyKeys = customer
    ? EDITABLE_FIELDS.map((f) => f.key).filter(
        (k) => (draft[k] ?? "") !== (customer[k] ?? ""),
      )
    : [];
  const hasChanges = dirtyKeys.length > 0;

  const handleChange = (key, value) => {
    setDraft((prev) => ({
      ...prev,
      [key]: value,
    }));
  };

  const handleCancelEdit = () => {
    setDraft(toDraft(customer));
    setEditing(false);
  };

  // Simpan satu field (dipakai isi cepat di luar mode edit)
  const handleSaveField = async (key) => {
    if (!customer || savingField || savingAll) return;

    const value = draft[key] ?? "";
    const originalValue = customer[key] ?? "";

    if (value === originalValue) return;

    if (key === "name" && !value.trim()) {
      notify.error("Nama klien tidak boleh kosong.");
      return;
    }

    setSavingField(key);

    try {
      const updated = await updateMutation.mutateAsync({
        id: customer.id,
        payload: {
          [key]: value,
        },
      });

      setDraft((prev) => ({
        ...prev,
        [key]: updated?.[key] ?? value,
      }));

      notify.success(
        `${EDITABLE_FIELDS.find((f) => f.key === key)?.label} berhasil disimpan.`,
      );
    } catch (error) {
      const apiError = normalizeApiError(error);
      notify.error(apiError.message);
    } finally {
      setSavingField(null);
    }
  };

  // Simpan semua field yang berubah dalam satu request (mode edit)
  const handleSaveAll = async () => {
    if (!customer || savingAll || savingField || !hasChanges) return;

    if (!draft.name.trim()) {
      notify.error("Nama klien tidak boleh kosong.");
      return;
    }

    const payload = Object.fromEntries(dirtyKeys.map((k) => [k, draft[k]]));
    setSavingAll(true);

    try {
      const updated = await updateMutation.mutateAsync({
        id: customer.id,
        payload,
      });

      setDraft((prev) => ({
        ...prev,
        ...Object.fromEntries(
          dirtyKeys.map((k) => [k, updated?.[k] ?? payload[k]]),
        ),
      }));
      setEditing(false);
      notify.success("Data klien berhasil disimpan.");
    } catch (error) {
      const apiError = normalizeApiError(error);
      notify.error(apiError.message);
    } finally {
      setSavingAll(false);
    }
  };

  const handleDelete = async (force = false) => {
    if (!customer) return;

    try {
      await deleteMutation.mutateAsync({ id: customer.id, force });

      setConfirmDelete(false);
      setConfirmForceDelete(false);
      notify.success("Klien berhasil dihapus.");
      onClose?.();
    } catch (error) {
      const apiError = normalizeApiError(error);

      if (!force && apiError.code === "CUSTOMER_HAS_BOOKINGS") {
        setConfirmDelete(false);
        setConfirmForceDelete(true);
        return;
      }

      notify.error(apiError.message);
    }
  };
  // Request render hanya jalan kalau ada tagihan (canCollect).
  // Kalau tidak, id dikirim null supaya query tidak aktif.
  const renderChat = useRenderCustomerChatTemplate(
    canCollect ? customerId : null,
    canCollect ? chatId : null,
  );
  // isFetching (bukan isPending): query yang nonaktif tetap berstatus pending
  const preparing = canCollect && renderChat.isFetching;

  const handleCollect = () => {
    if (!customer || !canCollect || preparing) return;

    const phone = whatsappUrl(customer.whatsapp);
    if (!phone) {
      notify.error("Nomor WhatsApp klien belum diisi.");
      return;
    }
    if (!chatId) {
      notify.error("Template chat penagihan belum dipilih.");
      return;
    }

    // GET: teksnya sudah dirender oleh hook di atas
    const text = renderChat.data?.text;
    if (!text) {
      notify.error("Isi template chat kosong.");
      return;
    }

    window.open(
      `https://wa.me/${phone}?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener,noreferrer",
    );
  };
  const columns = [
    {
      header: "Tanggal",
      align: "left",
      render: (row) =>
        row.start_at ? formatDate(row.start_at, timezone) : "-",
    },
    {
      header: "Jenis Sesi",
      align: "left",
      render: (row) => row.session_type || "-",
    },
    {
      header: "Paket",
      align: "left",
      render: (row) => row.package_name || "-",
    },
    {
      header: "Status",
      render: (row) => <BookingStatusTag status={row.status} />,
    },
    {
      header: "Total",
      render: (row) => formatRupiah(row.total_price),
    },
  ];

  return (
    <>
      <ResponsiveModal
        open={open}
        onClose={onClose}
        title="Detail Klien"
        size="lg"
      >
        <QueryState
          isLoading={isLoading}
          data={customer}
          onRetry={refetch}
          retrying={isFetching}
          message="Data klien tidak bisa dimuat."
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
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    {editing ? (
                      <input
                        value={draft.name}
                        disabled={savingAll}
                        onChange={(e) => handleChange("name", e.target.value)}
                        placeholder="Nama klien"
                        className={`${INPUT_CLASS} text-lg font-medium`}
                      />
                    ) : (
                      <h2 className="break-words text-lg font-medium">
                        {customer.name}
                      </h2>
                    )}

                    <p className="mt-1 text-xs text-secondary/60">
                      Klien sejak {formatDate(customer.created_at, timezone)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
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
                          label="Edit"
                          onClick={() => setEditing(true)}
                        />
                        <Button
                          type="button"
                          secondary
                          label="Hapus"
                          disabled={
                            deleteMutation.isPending || savingField !== null
                          }
                          onClick={() => setConfirmDelete(true)}
                        />
                      </>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {EDITABLE_FIELDS.filter(({ key }) => key !== "name").map(
                    (field) => (
                      <EditableField
                        key={field.key}
                        label={field.label}
                        value={draft[field.key]}
                        originalValue={customer[field.key]}
                        editing={editing}
                        multiline={field.multiline}
                        optional={field.optional}
                        format={field.format}
                        saving={savingField === field.key || savingAll}
                        onChange={(value) => handleChange(field.key, value)}
                        onSave={() => handleSaveField(field.key)}
                      />
                    ),
                  )}
                </div>
              </div>

              {/* Statistik */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <SectionTitle>Ringkasan Booking</SectionTitle>
                  <Button
                    type="button"
                    label={preparing ? "Menyiapkan..." : "Tagih hutang"}
                    disabled={
                      preparing || !customer.whatsapp || !chatId || !canCollect
                    }
                    onClick={handleCollect}
                  />
                </div>
                <div className="grid grid-cols-1 gap-2 lg:grid-cols-2">
                  <MetricCard
                    primary
                    name="Total Booking"
                    value={stats?.booking_count ?? 0}
                  />

                  <MetricCard
                    name="Total Tagihan"
                    value={formatRupiah(stats?.total_billed)}
                  />

                  <MetricCard
                    name="Total Dibayar"
                    value={formatRupiah(stats?.total_paid)}
                  />

                  <MetricCard
                    name="Booking Terakhir"
                    value={
                      stats?.last_booking_at
                        ? formatDate(stats.last_booking_at, timezone)
                        : "-"
                    }
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-xl border border-secondary/15 bg-surface p-3">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs text-secondary/60">
                      Booking Pertama
                    </span>
                    <span>
                      {stats?.first_booking_at
                        ? formatDate(stats.first_booking_at, timezone)
                        : "-"}
                    </span>
                  </div>

                  <div className="flex flex-col gap-1">
                    <span className="text-xs text-secondary/60">
                      Booking Terakhir
                    </span>
                    <span>
                      {stats?.last_booking_at
                        ? formatDate(stats.last_booking_at, timezone)
                        : "-"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Riwayat booking */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <SectionTitle>Riwayat Booking</SectionTitle>

                  <span className="text-xs text-secondary/60">
                    {customer.bookings?.length ?? 0} booking
                  </span>
                </div>

                {!customer.bookings?.length ? (
                  <p className="py-8 text-center text-secondary/70">
                    Klien belum memiliki booking.
                  </p>
                ) : (
                  <DataTable
                    accentHeader
                    columns={columns}
                    data={customer.bookings}
                    rowKey={(row) => row.id}
                  />
                )}

                <p className="text-xs text-secondary/50">
                  Menampilkan maksimal 20 booking terbaru.
                </p>
              </div>
            </div>
          )}
        </QueryState>
      </ResponsiveModal>

      <ConfirmModal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Hapus klien?"
        message={`Yakin ingin menghapus klien ${customer?.name ?? ""}?`}
        confirmLabel="Hapus"
        busyLabel="Menghapus..."
        onConfirm={() => handleDelete(false)}
      />

      <ConfirmModal
        open={confirmForceDelete}
        onClose={() => setConfirmForceDelete(false)}
        title="Hapus klien beserta relasinya?"
        message={`Klien ${customer?.name ?? ""} memiliki booking. Jika dihapus paksa, data booking tetap dipertahankan, tetapi tidak lagi terhubung dengan klien ini. Lanjutkan?`}
        confirmLabel="Hapus Paksa"
        busyLabel="Menghapus..."
        onConfirm={() => handleDelete(true)}
      />
    </>
  );
}
