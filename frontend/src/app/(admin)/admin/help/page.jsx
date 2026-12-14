"use client";

// Taruh sebagai app/admin/help/page.jsx
// Jumlah "../" di import mengikuti kedalaman folder; sesuaikan kalau berbeda.
// Tombol "+ tambah" ada di topbar (page-config.js): href ke /admin/help/create.

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import MetricCard from "../../../../components/metric-card.jsx";
import DataTable from "../../../../components/data-table.jsx";
import TableSection from "../../../../components/table-section.jsx";
import UniversalTag from "../../../../components/tag.jsx";
import Button from "../../../../components/button.jsx";
import ConfirmModal from "../../../../components/confirm-modal.jsx";
import notify from "../../../../lib/notify.js";
import { normalizeApiError } from "../../../../lib/api/errors.js";
import { formatDate } from "../../../../lib/format.js";
import { ADMIN_HELP_PATH } from "../../../../components/admin/help/blocks-model.js";
import { useMe } from "../../../../features/auth/hooks.js";
import {
  useAdminHelpPages,
  useDeleteHelpPage,
} from "../../../../features/admin/help/hooks.js";

const STATUS_OPTIONS = [
  { value: "active", label: "Aktif" },
  { value: "inactive", label: "Nonaktif" },
];

export default function AdminHelpPagesPage() {
  const router = useRouter();
  const { data: me } = useMe();
  const timeZone = me?.timezone ?? "Asia/Jakarta";
  const [filters, setFilters] = useState({ status: "", search: "" });
  const setFilter = (name) => (value) =>
    setFilters((prev) => ({ ...prev, [name]: value }));

  const { data, isLoading, isFetching, error, refetch } = useAdminHelpPages();

  useEffect(() => {
    if (!error) return;
    notify.error(normalizeApiError(error).message);
  }, [error]);

  // Hapus halaman: konfirmasi dulu. ConfirmModal mengunci tombolnya sendiri selama onConfirm berjalan,
  // jadi pakai mutateAsync dan error ditangani di sini (tidak di-throw).
  const [toDelete, setToDelete] = useState(null);
  const { mutateAsync: deletePage } = useDeleteHelpPage();

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await deletePage(toDelete.id);
      notify.success("Halaman bantuan dihapus");
    } catch (err) {
      notify.error(normalizeApiError(err).message);
    }
    setToDelete(null);
  };

  const all = useMemo(() => data ?? [], [data]);

  // Daftar tanpa paging dari server, jadi filter dan pencarian dikerjakan di sini.
  const rows = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return all.filter((p) => {
      if (filters.status === "active" && !p.is_active) return false;
      if (filters.status === "inactive" && p.is_active) return false;
      if (q && !`${p.title} ${p.key}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [all, filters.status, filters.search]);

  const metrics = [
    { name: "Total Halaman", value: all.length },
    { name: "Aktif", value: all.filter((p) => p.is_active).length },
    { name: "Nonaktif", value: all.filter((p) => !p.is_active).length },
  ];

  const columns = [
    {
      header: "No",
      render: (_, i) => i + 1,
      className: "w-12",
      hideOnMobile: true,
    },
    {
      header: "Judul",
      align: "left",
      primary: true,
      render: (row) => (
        <div className="flex flex-col">
          <span>{row.title}</span>
          <span className="text-xs font-normal text-secondary/60">
            {row.key}
          </span>
        </div>
      ),
    },
    {
      header: "Status",
      render: (row) =>
        row.is_active ? (
          <UniversalTag success>Aktif</UniversalTag>
        ) : (
          <UniversalTag danger>Nonaktif</UniversalTag>
        ),
    },
    { header: "Blok", render: (row) => row.block_count ?? 0 },
    {
      header: "Urutan",
      render: (row) => row.sort_order ?? 0,
      hideOnMobile: true,
    },
    {
      header: "Diperbarui",
      render: (row) => formatDate(row.updated_at, timeZone),
    },
    {
      header: "Aksi",
      actions: true,
      render: (row) => (
        <div className="flex gap-2">
          <Button
            type="button"
            label="Edit"
            onClick={() => router.push(`${ADMIN_HELP_PATH}/${row.id}`)}
          />
          <Button
            type="button"
            secondary
            label="Hapus"
            className="bg-secondary/5 text-destructive"
            onClick={() => setToDelete(row)}
          />
        </div>
      ),
    },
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

      <div className="flex justify-end">
        <div className="w-full max-w-[220px]">
          <Button
            type="button"
            secondary
            label="Perpustakaan Gambar"
            onClick={() => router.push(`${ADMIN_HELP_PATH}/assets`)}
          />
        </div>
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
          placeholder: "cari judul atau key ....",
        }}
        page={1}
        totalPages={1}
        onPageChange={() => {}}
      >
        {isLoading ? (
          <div className="flex flex-col gap-2" aria-busy="true">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-10 animate-pulse bg-secondary/10" />
            ))}
          </div>
        ) : !data ? (
          <div className="flex flex-col items-center gap-4 py-10">
            <p className="text-secondary/70">
              Data halaman bantuan tidak bisa dimuat.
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
        ) : rows.length === 0 ? (
          <p className="py-10 text-center text-secondary/70">
            {all.length === 0
              ? "Belum ada halaman bantuan."
              : "Tidak ada halaman yang cocok."}
          </p>
        ) : (
          <DataTable
            accentHeader
            columns={columns}
            data={rows}
            rowKey={(row) => row.id}
          />
        )}
      </TableSection>

      <ConfirmModal
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        title="Hapus halaman bantuan?"
        message={`Halaman "${toDelete?.title ?? ""}" (${toDelete?.key ?? ""}) dihapus permanen. Gambarnya tetap ada di perpustakaan. Kalau hanya ingin menyembunyikan tombol "?", nonaktifkan lewat Edit.`}
        confirmLabel="Hapus"
        onConfirm={confirmDelete}
      />
    </div>
  );
}
