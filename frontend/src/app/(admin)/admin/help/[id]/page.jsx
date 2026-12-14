"use client";

// Taruh sebagai app/admin/help/[id]/page.jsx
// (segmen statis "create" dan "assets" tetap diprioritaskan Next daripada [id], jadi tidak bentrok.)
// Jumlah "../" di import mengikuti kedalaman folder; sesuaikan kalau berbeda.

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Button from "../../../../../components/button.jsx";
import notify from "../../../../../lib/notify.js";
import { normalizeApiError } from "../../../../../lib/api/errors.js";
import HelpPageForm, {
  toServerError,
} from "../../../../../components/admin/help/page-form.jsx";
import {
  ADMIN_HELP_PATH,
  blocksToRows,
} from "../../../../../components/admin/help/blocks-model.js";
import {
  useAdminHelpPage,
  useUpdateHelpPage,
} from "../../../../../features/admin/help/hooks.js";

export default function AdminHelpEditPage() {
  const { id } = useParams();
  const router = useRouter();
  const { data, isLoading, isFetching, error, refetch } = useAdminHelpPage(id);
  const { mutate: updatePage, isPending } = useUpdateHelpPage(id);
  const [serverError, setServerError] = useState(null);

  useEffect(() => {
    if (!error) return;
    notify.error(normalizeApiError(error).message);
  }, [error]);

  const page = data?.data ?? null; // { data: {...} }

  // Respons detail -> nilai awal form + baris editor (blok image membawa `url` untuk pratinjau)
  const initial = useMemo(() => {
    if (!page) return null;
    return {
      form: {
        key: page.key ?? "",
        title: page.title ?? "",
        sortOrder: String(page.sort_order ?? 0),
        isActive: page.is_active !== false,
      },
      rows: blocksToRows(page.blocks),
    };
  }, [page]);

  const handleSubmit = (patch) => {
    setServerError(null);
    updatePage(patch, {
      onSuccess: () => {
        notify.success("Perubahan disimpan");
        router.replace(ADMIN_HELP_PATH);
      },
      onError: (err) => {
        const info = toServerError(err);
        setServerError(info);
        notify.error(info.message);
      },
    });
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-2 bg-surface" aria-busy="true">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-10 animate-pulse bg-secondary/10" />
        ))}
      </div>
    );
  }

  if (!initial) {
    return (
      <div className="flex flex-col items-center gap-4 py-10">
        <p className="text-secondary/70">Halaman bantuan tidak bisa dimuat.</p>
        <div className="w-full max-w-xs">
          <Button
            type="button"
            label="Coba Lagi"
            disabled={isFetching}
            onClick={() => refetch()}
          />
        </div>
      </div>
    );
  }

  return (
    <HelpPageForm
      key={page.id}
      mode="edit"
      initial={initial}
      original={page}
      isPending={isPending}
      serverError={serverError}
      onSubmit={handleSubmit}
      onCancel={() => router.back()}
    />
  );
}
