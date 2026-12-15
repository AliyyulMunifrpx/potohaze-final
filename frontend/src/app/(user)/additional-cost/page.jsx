"use client";

import { useEffect, useState } from "react";
import { IoCreateOutline, IoTrashOutline } from "react-icons/io5";
import DataTable from "../../../components/data-table.jsx";
import Button from "../../../components/button.jsx";
import ConfirmModal from "../../../components/confirm-modal.jsx";
import AdditionalCostModal from "../../../components/user/additional-cost-modal.jsx";
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import {
  useAdditionalCosts,
  useDeleteAdditionalCost,
} from "../../../features/user/additional-cost/hooks.js";

// Gaya sama dengan tombol di halaman checklist
const ICON_BUTTON =
  "rounded-full bg-surface p-2 enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-40";

export default function AdditionalCostPage() {
  const { data, isLoading, error, refetch, isRefetching } =
    useAdditionalCosts();
  const { mutateAsync: deleteCost } = useDeleteAdditionalCost();

  // `item` tetap terisi saat modal menutup supaya isinya tidak kosong
  // di tengah animasi keluar.
  const [edit, setEdit] = useState({ open: false, item: null });
  const [remove, setRemove] = useState({ open: false, item: null });

  useEffect(() => {
    if (!error) return;
    const apiError = normalizeApiError(error);
    notify.error(apiError.message);
  }, [error]);

  const handleDelete = async () => {
    try {
      await deleteCost(remove.item.id);
      notify.success("Biaya tambahan dihapus");
      setRemove((r) => ({ ...r, open: false }));
    } catch (err) {
      const apiError = normalizeApiError(err);
      notify.error(apiError.message);
    }
  };

  const columns = [
    { header: "No", render: (_, i) => i + 1, className: "w-12" },
    { header: "Nama", key: "name", align: "left" },
    {
      header: "Aksi",
      render: (row) => (
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            aria-label={`Edit ${row.name}`}
            onClick={() => setEdit({ open: true, item: row })}
            className={ICON_BUTTON}
          >
            <IoCreateOutline className="text-xl text-secondary" />
          </button>
          <button
            type="button"
            aria-label={`Hapus ${row.name}`}
            onClick={() => setRemove({ open: true, item: row })}
            className={ICON_BUTTON}
          >
            <IoTrashOutline className="text-xl text-destructive" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="flex min-h-full w-full flex-col gap-2 bg-surface">
      <div className="flex w-full flex-1 flex-col gap-2 bg-primary p-2">
        {isLoading ? (
          <div className="flex flex-col gap-2" aria-busy="true">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-10 animate-pulse bg-secondary/10" />
            ))}
          </div>
        ) : !data ? (
          <div className="flex flex-col items-center gap-4 py-10">
            <p className="text-secondary/70">
              Data biaya tambahan tidak bisa dimuat.
            </p>
            <div className="w-full max-w-xs">
              <Button
                type="button"
                label="Coba Lagi"
                disabled={isRefetching}
                onClick={() => refetch()}
              />
            </div>
          </div>
        ) : data.length === 0 ? (
          <p className="py-10 text-center text-secondary/70">
            Belum ada biaya tambahan.
          </p>
        ) : (
          <DataTable
            columns={columns}
            data={data}
            rowKey={(row) => row.id}
            accentHeader
          />
        )}
      </div>

      <AdditionalCostModal
        open={edit.open}
        onClose={() => setEdit((e) => ({ ...e, open: false }))}
        item={edit.item}
      />

      <ConfirmModal
        open={remove.open}
        onClose={() => setRemove((r) => ({ ...r, open: false }))}
        title="Hapus Biaya Tambahan"
        message={`Hapus "${remove.item?.name ?? ""}"? Biaya yang masih dipakai booking tidak bisa dihapus.`}
        confirmLabel="Hapus"
        busyLabel="Menghapus..."
        onConfirm={handleDelete}
      />
    </div>
  );
}
