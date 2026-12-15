"use client";

// Taruh sebagai app/admin/collage-assets/page.jsx
// Jumlah "../../" di import mengikuti kedalaman folder; sesuaikan kalau berbeda.

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import MetricCard from "../../../../components/metric-card.jsx";
import TableSection from "../../../../components/table-section.jsx";
import UniversalTag from "../../../../components/tag.jsx";
import Button from "../../../../components/button.jsx";
import ConfirmModal from "../../../../components/confirm-modal.jsx";
import AssetUploader from "../../../../components/admin/collage-asset-uploader.jsx";
import notify from "../../../../lib/notify.js";
import { normalizeApiError } from "../../../../lib/api/errors.js";
import {
  SAMPLE_PREFIX,
  THUMB_PREFIX,
  getAssetRole,
} from "../../../../components/admin/collage-editor-model.js";
import {
  useAdminCollageAssets,
  useAdminCollageTemplates,
  useDeleteCollageAsset,
} from "../../../../features/user/collage/hooks.js";

const LIMIT = 12; // kelipatan 2, 3, dan 4 supaya grid terisi rapi di tiap lebar layar

const ROLE_LABEL = {
  decoration: "Dekorasi",
  sample: "Foto contoh",
  thumbnail: "Thumbnail",
};
const ROLE_TONE = {
  decoration: {},
  sample: { info: true },
  thumbnail: { warning: true },
};

const ROLE_OPTIONS = [
  { value: "decoration", label: "Dekorasi" },
  { value: "sample", label: "Foto contoh" },
  { value: "thumbnail", label: "Thumbnail" },
];
const USAGE_OPTIONS = [
  { value: "used", label: "Sedang dipakai" },
  { value: "unused", label: "Belum dipakai" },
];

const formatBytes = (n) => {
  if (!Number.isFinite(n)) return "-";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
};

// Awalan nama (Contoh: / Thumbnail: ) hanya penanda peran; tidak perlu ditampilkan
const displayName = (asset) => {
  const name = String(asset.name ?? "");
  const role = getAssetRole(asset);
  if (role === "sample") return name.slice(SAMPLE_PREFIX.length);
  if (role === "thumbnail") return name.slice(THUMB_PREFIX.length);
  return name;
};

function AssetCard({ asset, thumbFor, thumbCheckPending, onDelete }) {
  const role = getAssetRole(asset);
  const name = displayName(asset);

  // `used_by` hanya menghitung elemen image / foto contoh. Thumbnail yang terpasang di `preview_url`
  // template tidak terhitung, jadi dicocokkan lewat URL; menghapusnya akan merusak thumbnail template itu.
  const usedAsThumb = thumbFor.length > 0;
  const inUse = asset.used_by > 0 || usedAsThumb;
  const blockedByCheck = role === "thumbnail" && thumbCheckPending;

  const usageText =
    asset.used_by > 0
      ? `dipakai ${asset.used_by} template`
      : usedAsThumb
        ? "dipakai sebagai thumbnail"
        : "belum dipakai";

  return (
    <li className="flex flex-col gap-4 rounded-xl bg-surface p-4">
      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-primary">
        <img
          src={asset.url}
          alt={name}
          crossOrigin="anonymous"
          className="h-full w-full object-contain"
        />
      </div>

      <div className="flex flex-col">
        <p className="truncate text-xl text-secondary" title={name}>
          {name}
        </p>
        <p className="text-sm text-secondary/70">
          {formatBytes(asset.size)} · {usageText}
        </p>
        {usedAsThumb && (
          <p className="truncate text-xs text-secondary/50">
            Thumbnail untuk: {thumbFor.map((t) => t.name).join(", ")}
          </p>
        )}
      </div>

      <Button
        type="button"
        secondary
        label="Hapus"
        className="mt-auto w-full bg-secondary/5 text-destructive"
        disabled={inUse || blockedByCheck}
        title={
          inUse
            ? "Masih dipakai template, lepaskan dulu dari template"
            : blockedByCheck
              ? "Memeriksa pemakaian thumbnail..."
              : undefined
        }
        onClick={onDelete}
      />
    </li>
  );
}

export default function AdminCollageAssetsPage() {
  const router = useRouter();
  const [filters, setFilters] = useState({
    role: "",
    usage: "",
    search: "",
    page: 1,
  });
  const [showUpload, setShowUpload] = useState(false);

  // Ganti filter apa pun -> kembali ke halaman 1
  const setFilter = (name) => (value) =>
    setFilters((prev) => ({ ...prev, [name]: value, page: 1 }));
  const setPage = (page) => setFilters((prev) => ({ ...prev, page }));

  const { data, isLoading, isFetching, error, refetch } =
    useAdminCollageAssets();
  const {
    data: templatesData,
    isLoading: templatesLoading,
    error: templatesError,
  } = useAdminCollageTemplates();

  useEffect(() => {
    if (!error) return;
    const apiError = normalizeApiError(error);
    notify.error(apiError.message);
  }, [error]);

  const all = useMemo(() => data?.data ?? [], [data]);

  // url thumbnail -> template yang memakainya (dari preview_url di daftar template)
  const thumbUsers = useMemo(() => {
    const map = new Map();
    for (const t of templatesData?.data ?? []) {
      if (!t.preview_url) continue;
      map.set(t.preview_url, [...(map.get(t.preview_url) ?? []), t]);
    }
    return map;
  }, [templatesData]);
  const thumbCheckPending = templatesLoading || Boolean(templatesError);

  const isUsed = (a) =>
    a.used_by > 0 || (thumbUsers.get(a.url) ?? []).length > 0;

  // Daftar gambar diasumsikan tanpa paging server, jadi filter dan paging dikerjakan di sini.
  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return all.filter((a) => {
      if (filters.role && getAssetRole(a) !== filters.role) return false;
      if (filters.usage === "used" && !isUsed(a)) return false;
      if (filters.usage === "unused" && isUsed(a)) return false;
      if (q && !displayName(a).toLowerCase().includes(q)) return false;
      return true;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, thumbUsers, filters.role, filters.usage, filters.search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / LIMIT));
  const page = Math.min(filters.page, totalPages);
  const rows = filtered.slice((page - 1) * LIMIT, page * LIMIT);

  const countRole = (role) =>
    all.filter((a) => getAssetRole(a) === role).length;
  const metrics = [
    { name: "Total Gambar", value: all.length },
    { name: "Dekorasi", value: countRole("decoration") },
    { name: "Foto Contoh", value: countRole("sample") },
    { name: "Thumbnail", value: countRole("thumbnail") },
  ];

  // Hapus gambar: konfirmasi dulu. ConfirmModal mengunci tombolnya sendiri selama onConfirm berjalan.
  const [toDelete, setToDelete] = useState(null);
  const { mutateAsync: deleteAsset } = useDeleteCollageAsset();

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await deleteAsset(toDelete.id);
      notify.success("Gambar dihapus");
      setToDelete(null);
    } catch (err) {
      const apiError = normalizeApiError(err);

      // 409 COLLAGE_ASSET_IN_USE membawa details.templates: [{ id, key, name }].
      // Lokasi persisnya di body kutebak: errors.details atau details. Cek di tab Network.
      const body = err?.response?.data;
      const d = body?.errors?.details ?? body?.details;
      const names = Array.isArray(d?.templates)
        ? d.templates.map((t) => t.name ?? t.key).join(", ")
        : "";
      notify.error(
        names ? `${apiError.message} (dipakai: ${names})` : apiError.message,
      );

      // gambar sudah tidak ada (mis. terhapus dari tempat lain): tutup, daftar dimuat ulang oleh hook
      if (apiError.status === 404) setToDelete(null);
    }
  };

  return (
    <div className="flex min-h-full w-full flex-col gap-2 bg-surface">
      <div className="grid grid-cols-2 md:grid-rows-2 lg:grid-cols-4 gap-2 lg:grid-rows-1">
        {data
          ? metrics.map((item, i) => (
              <MetricCard
                primary={i === 0}
                key={item.name}
                name={item.name}
                value={item.value}
              />
            ))
          : Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-24 flex-1 animate-pulse bg-secondary/10"
              />
            ))}
      </div>

      <div className="flex flex-wrap justify-end gap-2">
        <div className="w-full max-w-[200px]">
          <Button
            type="button"
            secondary
            label="Daftar Template"
            onClick={() => router.push("/admin/collage-templates")}
          />
        </div>
        <div className="w-full max-w-[200px]">
          <Button
            type="button"
            label={showUpload ? "Tutup Upload" : "Upload Gambar"}
            onClick={() => setShowUpload((v) => !v)}
          />
        </div>
      </div>

      {showUpload && (
        <div className="rounded-xl bg-primary p-4">
          <AssetUploader
            title="Upload gambar dekorasi baru (daun, pita, bingkai, dll). Foto contoh dan thumbnail dibuat dari editor template."
            onUploaded={() => setShowUpload(false)}
          />
        </div>
      )}

      <TableSection
        filters={[
          {
            type: "select",
            name: "role",
            value: filters.role,
            onChange: setFilter("role"),
            placeholder: "Semua Jenis",
            options: ROLE_OPTIONS,
          },
          {
            type: "select",
            name: "usage",
            value: filters.usage,
            onChange: setFilter("usage"),
            placeholder: "Semua Pemakaian",
            options: USAGE_OPTIONS,
          },
        ]}
        search={{
          value: filters.search,
          onChange: setFilter("search"),
          placeholder: "cari nama gambar ....",
        }}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
      >
        {isLoading ? (
          <div
            className="grid grid-cols-1 gap-4 rounded-xl bg-primary p-4 sm:grid-cols-2 lg:grid-cols-4"
            aria-busy="true"
          >
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-80 animate-pulse rounded-xl bg-secondary/10"
              />
            ))}
          </div>
        ) : !data ? (
          <div className="flex flex-col items-center gap-4 py-10">
            <p className="text-secondary/70">Data gambar tidak bisa dimuat.</p>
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
            Tidak ada gambar yang cocok.
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-4 rounded-xl bg-primary p-2 sm:grid-cols-2 lg:grid-cols-4">
            {rows.map((asset) => (
              <AssetCard
                key={asset.id}
                asset={asset}
                thumbFor={thumbUsers.get(asset.url) ?? []}
                thumbCheckPending={thumbCheckPending}
                onDelete={() => setToDelete(asset)}
              />
            ))}
          </ul>
        )}
      </TableSection>

      <ConfirmModal
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        title="Hapus gambar?"
        message={`Gambar "${toDelete ? displayName(toDelete) : ""}" dihapus permanen dari perpustakaan dan storage, dan tidak bisa dikembalikan.`}
        confirmLabel="Hapus"
        onConfirm={confirmDelete}
      />
    </div>
  );
}
