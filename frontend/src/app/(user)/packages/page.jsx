"use client";

// Taruh sebagai app/.../packages/page.jsx (daftar paket milik user)
// Jumlah "../" di import mengikuti kedalaman folder (3 tingkat); sesuaikan.
// Buat paket: tombol "+ Paket" di topbar (lihat page-config.js dan topbar-actions.jsx), membuka PackageModal.
// Edit paket: tombol Edit di card membuka PackageModal yang sama.

import { useEffect, useMemo, useState } from "react";
import { RiVipCrownFill } from "react-icons/ri";
import MetricCard from "../../../components/metric-card.jsx";
import TableSection from "../../../components/table-section.jsx";
import UniversalTag from "../../../components/tag.jsx";
import Button from "../../../components/button.jsx";
import ConfirmModal from "../../../components/confirm-modal.jsx";
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import PackageModal from "../../../components/user/packages/package-modal.jsx";
import { formatRupiah } from "../../../lib/format.js";
import { toList } from "../../../lib/to-list.js";
import {
  useDeletePackage,
  usePackages,
} from "../../../features/user/package/hooks.js";

const STATUS_OPTIONS = [
  { value: "active", label: "Aktif" },
  { value: "inactive", label: "Nonaktif" },
];
const VISIBLE_ITEMS = 4;

function PackageCard({ pkg, onEdit, onDelete }) {
  const items = pkg.items ?? [];
  const shown = items.slice(0, VISIBLE_ITEMS);

  return (
    <li className="flex flex-col gap-4 rounded-xl bg-surface p-4">
      <div className="flex flex-col gap-1">
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 break-words text-xl text-secondary">
            {pkg.name}
          </p>
          <div className="flex shrink-0 flex-col items-end gap-1">
            {!pkg.is_active && <UniversalTag danger>Nonaktif</UniversalTag>}
            {pkg.show_public === false && (
              <UniversalTag warning>Internal</UniversalTag>
            )}
          </div>
        </div>
        <p className="text-lg font-semibold text-secondary">
          {formatRupiah(pkg.price)}
        </p>
        {pkg.tag && (
          <span className="flex w-fit items-center gap-1 rounded-full bg-accent/20 px-3 py-1 text-sm text-secondary">
            <RiVipCrownFill className="text-accent" />
            {pkg.tag}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-1 text-sm text-secondary/70">
        {items.length === 0 ? (
          <p>Belum ada isi paket.</p>
        ) : (
          <>
            <ul className="list-disc pl-5">
              {shown.map((item, i) => (
                <li
                  key={item.id ?? i}
                  className={
                    item.is_active === false ? "line-through opacity-60" : ""
                  }
                >
                  <span className="break-words">{item.name}</span>
                  {item.note && (
                    <span className="block break-words text-xs opacity-70">
                      {item.note}
                    </span>
                  )}
                </li>
              ))}
            </ul>
            {items.length > shown.length && (
              <p>+{items.length - shown.length} item lainnya</p>
            )}
          </>
        )}
      </div>

      <div className="mt-auto flex gap-2">
        <Button
          type="button"
          label="Edit"
          className="w-full flex-1"
          onClick={onEdit}
        />
        <Button type="button" cancel label="Hapus" onClick={onDelete} />
      </div>
    </li>
  );
}

export default function UserPackagesPage() {
  const [editing, setEditing] = useState(null); // paket yang sedang diedit di modal
  const [filters, setFilters] = useState({ status: "", search: "" });
  const setFilter = (name) => (value) =>
    setFilters((prev) => ({ ...prev, [name]: value }));

  const { data, isLoading, isFetching, error, refetch } = usePackages();

  useEffect(() => {
    if (!error) return;
    notify.error(normalizeApiError(error).message);
  }, [error]);

  // Hapus paket: konfirmasi dulu. ConfirmModal mengunci tombolnya sendiri selama onConfirm berjalan,
  // jadi pakai mutateAsync dan error ditangani di sini (tidak di-throw).
  const [toDelete, setToDelete] = useState(null);
  const { mutateAsync: deletePackage } = useDeletePackage();

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await deletePackage(toDelete.id);
      notify.success("Paket dihapus");
    } catch (err) {
      notify.error(normalizeApiError(err).message);
    }
    setToDelete(null);
  };

  const all = useMemo(() => toList(data), [data]);

  // Maks 15 paket dan tanpa paging dari server, jadi filter dikerjakan di sini.
  const rows = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return all.filter((p) => {
      if (filters.status === "active" && !p.is_active) return false;
      if (filters.status === "inactive" && p.is_active) return false;
      if (q && !(p.name ?? "").toLowerCase().includes(q)) return false;
      return true;
    });
  }, [all, filters.status, filters.search]);

  const metrics = [
    { name: "Total Paket", value: all.length },
    { name: "Aktif", value: all.filter((p) => p.is_active).length },
    { name: "Nonaktif", value: all.filter((p) => !p.is_active).length },
  ];

  return (
    <div className="flex min-h-full w-full flex-col gap-2 bg-surface">
      <div className="grid grid-cols-3 gap-2">
        {data
          ? metrics.map((item, i) => (
              <MetricCard
                primary={i === 0}
                key={item.name}
                name={item.name}
                value={item.value}
              />
            ))
          : Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-24 flex-1 animate-pulse bg-secondary/10"
              />
            ))}
      </div>

      <TableSection
        filters={[
          {
            type: "select",
            name: "status",
            value: filters.status,
            onChange: setFilter("status"),
            placeholder: "Semua Status",
            options: STATUS_OPTIONS,
          },
        ]}
        search={{
          value: filters.search,
          onChange: setFilter("search"),
          placeholder: "cari nama paket ....",
        }}
        page={1}
        totalPages={1}
        onPageChange={() => {}}
      >
        {isLoading ? (
          <div
            className="grid grid-cols-1 gap-4 rounded-xl bg-primary p-4 sm:grid-cols-2 lg:grid-cols-3"
            aria-busy="true"
          >
            {Array.from({ length: 3 }).map((_, i) => (
              <div
                key={i}
                className="h-56 animate-pulse rounded-xl bg-secondary/10"
              />
            ))}
          </div>
        ) : !data ? (
          <div className="flex flex-col items-center gap-4 py-10">
            <p className="text-secondary/70">Data paket tidak bisa dimuat.</p>
            <div className="w-full max-w-xs">
              <Button
                type="button"
                label="Coba Lagi"
                disabled={isFetching}
                onClick={() => refetch()}
              />
            </div>
          </div>
        ) : rows.length === 0 ? (
          <p className="py-10 text-center text-secondary/70">
            {all.length === 0
              ? "Belum ada paket. Buat paket pertamamu."
              : "Tidak ada paket yang cocok."}
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-4 rounded-xl bg-primary p-4 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((pkg) => (
              <PackageCard
                key={pkg.id}
                pkg={pkg}
                onEdit={() => setEditing(pkg)}
                onDelete={() => setToDelete(pkg)}
              />
            ))}
          </ul>
        )}
      </TableSection>

      <PackageModal
        open={Boolean(editing)}
        pkg={editing}
        onClose={() => setEditing(null)}
      />

      <ConfirmModal
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        title="Hapus paket?"
        message={`Paket "${toDelete?.name ?? ""}" beserta isinya dihapus permanen. Booking yang pernah memakainya tetap utuh (nama dan harga paket tersimpan). Kalau hanya ingin menyembunyikannya dari pilihan booking, nonaktifkan lewat Edit.`}
        confirmLabel="Hapus"
        onConfirm={confirmDelete}
      />
    </div>
  );
}
