"use client";

// Taruh sebagai app/admin/compro-templates/page.jsx
// Jumlah "../" di import mengikuti kedalaman folder; sesuaikan kalau berbeda.

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import MetricCard from "../../../../components/metric-card.jsx";
import TableSection from "../../../../components/table-section.jsx";
import UniversalTag from "../../../../components/tag.jsx";
import Button from "../../../../components/button.jsx";
import notify from "../../../../lib/notify.js";
import { normalizeApiError } from "../../../../lib/api/errors.js";
import CollageTemplateCard from "../../../../components/collage-template-card.jsx";
import { useAdminComproTemplates } from "../../../../features/compro/hooks.js";

const LIMIT = 12; // kelipatan 2, 3, dan 4 supaya grid terisi rapi di tiap lebar layar

const STATUS_OPTIONS = [
  { value: "active", label: "Aktif" },
  { value: "inactive", label: "Nonaktif" },
];
const PLAN_OPTIONS = [
  { value: "free", label: "Gratis" },
  { value: "pro", label: "Khusus PRO" },
];

// Card yang sama dengan daftar template kolase; yang beda hanya isi barisnya.
function ComproCard({ template }) {
  const sectionCount = template.schema?.sections?.length ?? 0;

  return (
    <CollageTemplateCard
      template={template}
      subtitle={`${sectionCount} bagian · schema v${template.schema_version ?? 1}`}
      media={
        template.preview_url ? (
          <img
            src={template.preview_url}
            alt={template.name}
            className="h-full w-full object-contain"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-sm text-secondary/40">
            Belum ada pratinjau
          </div>
        )
      }
      overlay={
        !template.is_active && (
          <div className="absolute left-2 top-2">
            <UniversalTag danger>Nonaktif</UniversalTag>
          </div>
        )
      }
      meta={
        <>
          <p className="truncate text-xs text-secondary/50">{template.key}</p>
          <p className="text-xs text-secondary/50">
            dipakai {template.profiles_using ?? 0} compro
          </p>
        </>
      }
    />
  );
}

export default function AdminComproTemplatesPage() {
  const router = useRouter();
  const [filters, setFilters] = useState({
    status: "",
    plan: "",
    search: "",
    page: 1,
  });

  // Ganti filter apa pun -> kembali ke halaman 1
  const setFilter = (name) => (value) =>
    setFilters((prev) => ({ ...prev, [name]: value, page: 1 }));
  const setPage = (page) => setFilters((prev) => ({ ...prev, page }));

  const { data, isLoading, isFetching, error, refetch } =
    useAdminComproTemplates();

  useEffect(() => {
    if (!error) return;
    const apiError = normalizeApiError(error);
    notify.error(apiError.message);
  }, [error]);

  const all = useMemo(() => data?.data ?? [], [data]);

  // Daftar admin diasumsikan tanpa paging server, jadi filter dan paging dikerjakan di sini.
  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return all.filter((t) => {
      if (filters.status === "active" && !t.is_active) return false;
      if (filters.status === "inactive" && t.is_active) return false;
      if (filters.plan === "pro" && !t.pro_required) return false;
      if (filters.plan === "free" && t.pro_required) return false;
      if (q && !`${t.name} ${t.key}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [all, filters.status, filters.plan, filters.search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / LIMIT));
  const page = Math.min(filters.page, totalPages);
  const rows = filtered.slice((page - 1) * LIMIT, page * LIMIT);

  const metrics = [
    { name: "Total Template", value: all.length },
    { name: "Aktif", value: all.filter((t) => t.is_active).length },
    { name: "Khusus PRO", value: all.filter((t) => t.pro_required).length },
    {
      name: "Compro Memakai",
      value: all.reduce((sum, t) => sum + (t.profiles_using ?? 0), 0),
    },
  ];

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

      <div className="flex justify-end">
        <div className="w-full max-w-[200px]">
          <Button
            type="button"
            label="Buat Template"
            onClick={() => router.push("/admin/company-profile/create")}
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
          {
            type: "select",
            name: "plan",
            value: filters.plan,
            onChange: setFilter("plan"),
            placeholder: "Semua Akses",
            options: PLAN_OPTIONS,
          },
        ]}
        search={{
          value: filters.search,
          onChange: setFilter("search"),
          placeholder: "cari nama atau key ....",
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
            <p className="text-secondary/70">
              Data template tidak bisa dimuat.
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
            Tidak ada template yang cocok.
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-4 rounded-xl bg-primary p-4 sm:grid-cols-2 lg:grid-cols-4">
            {rows.map((template) => (
              <ComproCard key={template.id} template={template} />
            ))}
          </ul>
        )}
      </TableSection>
    </div>
  );
}
