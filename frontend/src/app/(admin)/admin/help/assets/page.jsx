"use client";

// Taruh sebagai app/admin/help/assets/page.jsx  (Perpustakaan Gambar bantuan)
// Jumlah "../" di import mengikuti kedalaman folder; sesuaikan kalau berbeda.

import { useEffect, useMemo, useState } from "react";
import TableSection from "../../../../../components/table-section.jsx";
import UniversalTag from "../../../../../components/tag.jsx";
import Button from "../../../../../components/button.jsx";
import ConfirmModal from "../../../../../components/confirm-modal.jsx";
import notify from "../../../../../lib/notify.js";
import { normalizeApiError } from "../../../../../lib/api/errors.js";
import HelpAssetUploader from "../../../../../components/admin/help/asset-uploader.jsx";
import { readDetails } from "../../../../../components/admin/help/blocks-model.js";
import {
  useAdminHelpAssets,
  useDeleteHelpAsset,
} from "../../../../../features/help/admin-hooks.js";

const USAGE_OPTIONS = [
  { value: "used", label: "Sedang dipakai" },
  { value: "unused", label: "Belum dipakai" },
];

const formatSize = (bytes) =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;

const inUseMessage = (pages) =>
  `Gambar masih dipakai${
    pages?.length
      ? `: ${pages.map((p) => p.title || p.key).join(", ")}`
      : " oleh halaman bantuan"
  }. Ganti atau hapus blok gambarnya dulu, atau hapus halamannya.`;

function AssetCard({ asset, onDelete }) {
  return (
    <li className="flex flex-col gap-3 rounded-xl bg-surface p-3">
      <div className="flex aspect-video items-center justify-center overflow-hidden rounded-lg bg-secondary/5">
        <img
          src={asset.url}
          alt={asset.name}
          loading="lazy"
          className="h-full w-full object-contain"
        />
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <p className="break-words text-secondary">{asset.name}</p>
        <p className="text-xs text-secondary/60">
          {formatSize(asset.size)} ·{" "}
          {asset.mime?.replace("image/", "").toUpperCase()}
        </p>
        {asset.used_by > 0 ? (
          <UniversalTag success>Dipakai {asset.used_by} halaman</UniversalTag>
        ) : (
          <UniversalTag>Belum dipakai</UniversalTag>
        )}
      </div>
      <div className="mt-auto">
        <Button
          type="button"
          secondary
          label="Hapus"
          className="bg-secondary/5 text-destructive"
          onClick={onDelete}
        />
      </div>
    </li>
  );
}

export default function AdminHelpAssetsPage() {
  const [filters, setFilters] = useState({ usage: "", search: "" });
  const setFilter = (name) => (value) =>
    setFilters((prev) => ({ ...prev, [name]: value }));

  const { data, isLoading, isFetching, error, refetch } = useAdminHelpAssets();

  useEffect(() => {
    if (!error) return;
    notify.error(normalizeApiError(error).message);
  }, [error]);

  const [toDelete, setToDelete] = useState(null);
  const { mutateAsync: deleteAsset } = useDeleteHelpAsset();

  const askDelete = (asset) => {
    // Sudah kelihatan dari daftar: tidak perlu membuka konfirmasi lalu ditolak server.
    if (asset.used_by > 0) {
      notify.error(inUseMessage(null));
      return;
    }
    setToDelete(asset);
  };

  // ConfirmModal mengunci tombolnya sendiri selama berjalan: pakai mutateAsync, error ditangani di sini.
  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await deleteAsset(toDelete.id);
      notify.success("Gambar dihapus");
    } catch (err) {
      const apiError = normalizeApiError(err);
      if (apiError.code === "HELP_ASSET_IN_USE") {
        notify.error(inUseMessage(readDetails(err).pages)); // details.pages = [{ id, key, title }]
      } else {
        notify.error(apiError.message);
      }
    }
    setToDelete(null);
  };

  const all = useMemo(() => data?.data ?? [], [data]);
  const rows = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return all.filter((a) => {
      if (filters.usage === "used" && !(a.used_by > 0)) return false;
      if (filters.usage === "unused" && a.used_by > 0) return false;
      if (q && !(a.name ?? "").toLowerCase().includes(q)) return false;
      return true;
    });
  }, [all, filters.usage, filters.search]);

  return (
    <div className="flex min-h-full w-full flex-col gap-2 bg-surface">
      <section className="flex flex-col gap-2 rounded-xl bg-primary p-4">
        <p className="text-xl font-semibold text-secondary">Unggah gambar</p>
        <p className="text-sm text-secondary/60">
          PNG, WebP, atau JPEG, maks 3 MB (yang lebih besar diperkecil
          otomatis).
        </p>
        <HelpAssetUploader />
      </section>

      <TableSection
        filters={[
          {
            type: "select",
            name: "usage",
            value: filters.usage,
            onChange: setFilter("usage"),
            placeholder: "Semua Gambar",
            options: USAGE_OPTIONS,
          },
        ]}
        search={{
          value: filters.search,
          onChange: setFilter("search"),
          placeholder: "cari nama gambar ....",
        }}
        page={1}
        totalPages={1}
        onPageChange={() => {}}
      >
        {isLoading ? (
          <div
            className="grid grid-cols-1 gap-4 rounded-xl bg-primary p-4 sm:grid-cols-2 lg:grid-cols-4"
            aria-busy="true"
          >
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-60 animate-pulse rounded-xl bg-secondary/10"
              />
            ))}
          </div>
        ) : !data ? (
          <div className="flex flex-col items-center gap-4 py-10">
            <p className="text-secondary/70">
              Perpustakaan gambar tidak bisa dimuat.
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
              ? "Belum ada gambar."
              : "Tidak ada gambar yang cocok."}
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-4 rounded-xl bg-primary p-4 sm:grid-cols-2 lg:grid-cols-4">
            {rows.map((asset) => (
              <AssetCard
                key={asset.id}
                asset={asset}
                onDelete={() => askDelete(asset)}
              />
            ))}
          </ul>
        )}
      </TableSection>

      <ConfirmModal
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        title="Hapus gambar?"
        message={`Gambar "${toDelete?.name ?? ""}" dihapus permanen dari perpustakaan dan storage.`}
        confirmLabel="Hapus"
        onConfirm={confirmDelete}
      />
    </div>
  );
}
