"use client";

import { useEffect, useState } from "react";
import { IoIosArrowDown, IoIosArrowUp } from "react-icons/io";
import { IoCreateOutline, IoTrashOutline } from "react-icons/io5";
import DataTable from "../../../components/data-table.jsx";
import ConfirmModal from "../../../components/confirm-modal.jsx";
import ModalTemplateModal from "../../../components/user/modal-template-modal.jsx";
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import {
  useModalTemplate,
  useDeleteModalTemplate,
  useReorderModalTemplate,
} from "../../../features/user/modal-template/hooks.js";
import Button from "../../../components/button.jsx";

const ICON_BUTTON =
  "rounded-full bg-surface p-2 enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-40";

const formatRupiah = (amount) => `Rp ${Number(amount).toLocaleString("id-ID")}`;

export default function ModalTemplatePage() {
  const { data, isLoading, error, refetch, isRefetching } = useModalTemplate();

  const { mutateAsync: reorder, isPending: isReordering } =
    useReorderModalTemplate();

  const { mutateAsync: deleteItem } = useDeleteModalTemplate();

  const [edit, setEdit] = useState({ open: false, item: null });
  const [remove, setRemove] = useState({ open: false, item: null });

  useEffect(() => {
    if (!error) return;

    const apiError = normalizeApiError(error);
    notify.error(apiError.message);
  }, [error]);

  const items = [...(data ?? [])].sort((a, b) => a.order - b.order);

  const move = async (index, delta) => {
    const target = index + delta;

    if (isReordering || target < 0 || target >= items.length) return;

    const ids = items.map((item) => item.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];

    try {
      await reorder(ids);
    } catch (err) {
      const apiError = normalizeApiError(err);
      notify.error(apiError.message);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteItem(remove.item.id);

      notify.success("Template modal dihapus");
      setRemove((r) => ({ ...r, open: false }));
    } catch (err) {
      const apiError = normalizeApiError(err);
      notify.error(apiError.message);
    }
  };

  const columns = [
    {
      header: "No",
      render: (_, i) => i + 1,
      className: "w-12",
    },
    {
      header: "Nama Template",
      key: "name",
      align: "left",
    },
    {
      header: "Nominal",
      render: (row) => formatRupiah(row.amount),
    },
    {
      header: "Urutkan",
      render: (_, i) => (
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            aria-label="Naikkan"
            disabled={isReordering || i === 0}
            onClick={() => move(i, -1)}
            className={ICON_BUTTON}
          >
            <IoIosArrowUp className="text-xl text-secondary" />
          </button>

          <button
            type="button"
            aria-label="Turunkan"
            disabled={isReordering || i === items.length - 1}
            onClick={() => move(i, 1)}
            className={ICON_BUTTON}
          >
            <IoIosArrowDown className="text-xl text-secondary" />
          </button>
        </div>
      ),
    },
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
              Data template modal tidak bisa dimuat.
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
        ) : items.length === 0 ? (
          <p className="py-10 text-center text-secondary/70">
            Belum ada template modal.
          </p>
        ) : (
          <DataTable
            columns={columns}
            data={items}
            rowKey={(row) => row.id}
            accentHeader
          />
        )}
      </div>

      <ModalTemplateModal
        open={edit.open}
        onClose={() => setEdit((e) => ({ ...e, open: false }))}
        item={edit.item}
      />

      <ConfirmModal
        open={remove.open}
        onClose={() => setRemove((r) => ({ ...r, open: false }))}
        title="Hapus Template Modal"
        message={`Hapus "${remove.item?.name ?? ""}" dari template? Modal booking yang sudah ada tidak berubah karena itu salinan.`}
        confirmLabel="Hapus"
        busyLabel="Menghapus..."
        onConfirm={handleDelete}
      />
    </div>
  );
}
