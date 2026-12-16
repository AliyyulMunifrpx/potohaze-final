"use client";

// components/user/booking-additional-costs-section.jsx
// Section Biaya Tambahan di detail booking, lengkap dengan tambah / ubah / hapus.
// Berbeda dari section lain, datanya tidak di-fetch sendiri: biaya tambahan sudah
// ikut di detail booking, jadi cukup dikirim lewat props:
//   <AdditionalCostsSection bookingId={booking.id} costs={booking.additional_costs} />
// Setelah tambah / ubah / hapus, hooks me-refetch detail booking sehingga `costs` ikut baru.

import { useState } from "react";
import DataTable from "../data-table.jsx";
import ConfirmModal from "../confirm-modal.jsx";
import Button from "../button.jsx";
import UniversalTag from "../tag.jsx";
import BookingAddItemModal from "./booking-add-item-modal.jsx";
import BookingEditItemModal from "./booking-edit-item-modal.jsx";
import notify from "../../lib/notify.js";
import { normalizeApiError } from "../../lib/api/errors.js";
import { formatRupiah } from "../../lib/format.js";
import { useDeleteBookingCost } from "../../features/user/booking/additional-costs/hooks.js";

// Batas biaya tambahan per booking (TOO_MANY_ADDITIONAL_COSTS di server)
const MAX_COSTS = 50;

export default function AdditionalCostsSection({ bookingId, costs }) {
  const list = costs ?? [];
  const deleteMutation = useDeleteBookingCost();

  const [adding, setAdding] = useState(false);
  const [editingCost, setEditingCost] = useState(null); // baris additional_costs
  const [deletingCost, setDeletingCost] = useState(null); // baris additional_costs

  // Jenis biaya master yang sudah dipasang (biaya custom tidak punya id master)
  const existingCostIds = list
    .map((cost) => cost.additional_cost_id)
    .filter(Boolean);

  const handleDelete = async () => {
    if (!deletingCost) return;

    try {
      await deleteMutation.mutateAsync({
        bookingId,
        costId: deletingCost.id,
      });

      setDeletingCost(null);
      notify.success("Biaya tambahan berhasil dihapus.");
    } catch (error) {
      const apiError = normalizeApiError(error);
      notify.error(apiError.message);
    }
  };

  const columns = [
    {
      header: "Nama",
      key: "name",
      align: "left",
      primary: true,
      render: (row) => (
        <span className="flex flex-wrap items-center gap-2">
          {row.name}
          {row.is_custom && <UniversalTag info>Custom</UniversalTag>}
        </span>
      ),
    },
    { header: "Harga", render: (row) => formatRupiah(row.price) },
    { header: "Catatan", align: "left", render: (row) => row.note || "-" },
    {
      header: "Aksi",
      render: (row) => (
        <span className="flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => setEditingCost(row)}
            className="cursor-pointer text-sm text-accent hover:underline"
          >
            Ubah
          </button>
          <button
            type="button"
            onClick={() => setDeletingCost(row)}
            className="cursor-pointer text-sm text-destructive hover:underline"
          >
            Hapus
          </button>
        </span>
      ),
    },
  ];

  return (
    <>
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <h3 className="font-medium">Biaya Tambahan</h3>

          <div className="flex items-center gap-3">
            <span className="text-xs text-secondary/60">
              {list.length} item
            </span>
            <Button
              type="button"
              className="py-2"
              label="+ Tambah"
              disabled={list.length >= MAX_COSTS}
              onClick={() => setAdding(true)}
            />
          </div>
        </div>

        {list.length === 0 ? (
          <p className="py-8 text-center text-secondary/70">
            Booking ini belum punya biaya tambahan.
          </p>
        ) : (
          <DataTable
            accentHeader
            columns={columns}
            data={list}
            rowKey={(row) => row.id}
          />
        )}
      </section>

      <BookingAddItemModal
        kind="cost"
        open={adding}
        onClose={() => setAdding(false)}
        bookingId={bookingId}
        existing={existingCostIds}
      />

      <BookingEditItemModal
        kind="cost"
        open={Boolean(editingCost)}
        onClose={() => setEditingCost(null)}
        bookingId={bookingId}
        item={editingCost}
      />

      <ConfirmModal
        open={Boolean(deletingCost)}
        onClose={() => setDeletingCost(null)}
        title="Hapus biaya tambahan?"
        message={`Yakin ingin menghapus biaya ${deletingCost?.name ?? ""} (${formatRupiah(deletingCost?.price ?? 0)}) dari booking ini? Total harga akan dihitung ulang.`}
        confirmLabel="Hapus"
        busyLabel="Menghapus..."
        onConfirm={handleDelete}
      />
    </>
  );
}
