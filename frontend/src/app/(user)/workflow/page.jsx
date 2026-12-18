"use client";

import { useEffect, useState } from "react";
import { IoIosArrowDown, IoIosArrowUp } from "react-icons/io";
import { IoCreateOutline, IoTrashOutline } from "react-icons/io5";

import DataTable from "../../../components/data-table.jsx";
import Button from "../../../components/button.jsx";
import ConfirmModal from "../../../components/confirm-modal.jsx";
import WorkflowModal from "../../../components/user/workflow-modal.jsx";

import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";

import {
  useWorkflows,
  useDeleteWorkflow,
  useReorderWorkflows,
} from "../../../features/user/workflow/hooks.js";

const ICON_BUTTON =
  "rounded-full bg-surface p-2 enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-40";

export default function WorkflowPage() {
  const { data, isLoading, error, refetch, isRefetching } = useWorkflows();

  const { mutateAsync: reorder, isPending: isReordering } =
    useReorderWorkflows();

  const { mutateAsync: deleteWorkflow, isPending: isDeleting } =
    useDeleteWorkflow();

  const [edit, setEdit] = useState({
    open: false,
    item: null,
  });

  const [remove, setRemove] = useState({
    open: false,
    item: null,
    force: false,
    usedInBookings: 0,
  });

  // Urutan yang menunggu konfirmasi (null = modal tertutup)
  const [pendingIds, setPendingIds] = useState(null);
  // Sudah pernah menyetujui pemberitahuan di halaman ini
  const [orderNoticeSeen, setOrderNoticeSeen] = useState(false);
  useEffect(() => {
    if (!error) return;

    const apiError = normalizeApiError(error);
    notify.error(apiError.message);
  }, [error]);

  const items = [...(data ?? [])].sort((a, b) => a.order - b.order);

  // Tukar posisi tahap
  const saveOrder = async (ids) => {
    try {
      await reorder(ids);
    } catch (err) {
      const apiError = normalizeApiError(err);
      notify.error(apiError.message);

      // Daftar tahap di layar sudah tidak sama dengan di server
      if (apiError.code === "WORKFLOW_ORDER_MISMATCH") refetch();
    }
  };

  // Tukar posisi tahap
  const move = (index, delta) => {
    const target = index + delta;

    if (isReordering || target < 0 || target >= items.length) {
      return;
    }

    const ids = items.map((item) => item.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];

    if (orderNoticeSeen) {
      saveOrder(ids);
    } else {
      setPendingIds(ids);
    }
  };

  const handleConfirmOrder = async () => {
    setOrderNoticeSeen(true);
    await saveOrder(pendingIds);
    setPendingIds(null);
  };
  // Request hapus
  const handleDelete = async () => {
    try {
      await deleteWorkflow({
        id: remove.item.id,
        force: remove.force,
      });

      notify.success("Tahap workflow dihapus");

      setRemove({
        open: false,
        item: null,
        force: false,
        usedInBookings: 0,
      });
    } catch (err) {
      const apiError = normalizeApiError(err);

      // Tahap sedang digunakan oleh booking.
      // Tampilkan konfirmasi hapus paksa.
      if (apiError.code === "WORKFLOW_IN_USE" && !remove.force) {
        const usedInBookings = Number(apiError.details?.used_in_bookings) || 0;

        setRemove((r) => ({
          ...r,
          open: true,
          force: true,
          usedInBookings,
        }));

        return;
      }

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
      header: "Nama Tahap",
      key: "name",
      align: "left",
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
            onClick={() =>
              setEdit({
                open: true,
                item: row,
              })
            }
            className={ICON_BUTTON}
          >
            <IoCreateOutline className="text-xl text-secondary" />
          </button>

          <button
            type="button"
            aria-label={`Hapus ${row.name}`}
            onClick={() =>
              setRemove({
                open: true,
                item: row,
                force: false,
                usedInBookings: 0,
              })
            }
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
              Data workflow tidak bisa dimuat.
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
            Belum ada tahap alur kerja.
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

      <WorkflowModal
        open={edit.open}
        onClose={() =>
          setEdit((e) => ({
            ...e,
            open: false,
          }))
        }
        item={edit.item}
      />

      <ConfirmModal
        open={remove.open}
        onClose={() =>
          setRemove((r) => ({
            ...r,
            open: false,
          }))
        }
        title={remove.force ? "Hapus Tahap Workflow?" : "Hapus Tahap Workflow"}
        message={
          remove.force
            ? `Tahap "${remove.item?.name ?? ""}" ini memiliki status selesai pada ${remove.usedInBookings} booking. Jika dilanjutkan, progres tahap ini akan dihapus dari semua booking tersebut. Tindakan ini tidak dapat dibatalkan.`
            : `Hapus tahap "${remove.item?.name ?? ""}"? Tahap ini juga akan dihapus dari semua booking yang menggunakannya. Jika terdapat tahap yang sudah selesai, sistem akan meminta konfirmasi tambahan.`
        }
        confirmLabel={remove.force ? "Ya, Hapus Semua" : "Hapus"}
        busyLabel="Menghapus..."
        onConfirm={handleDelete}
      />
      <ConfirmModal
        open={pendingIds !== null}
        onClose={() => setPendingIds(null)}
        title="Ubah Urutan Tahap?"
        message="Urutan baru berlaku untuk booking berikutnya. Booking yang sudah ada tetap memakai urutan lamanya (bisa diurutkan per booking)."
        confirmLabel="Ubah Urutan"
        busyLabel="Menyimpan..."
        onConfirm={handleConfirmOrder}
      />
    </div>
  );
}
