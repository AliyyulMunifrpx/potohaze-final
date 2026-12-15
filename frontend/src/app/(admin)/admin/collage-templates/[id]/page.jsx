"use client";

// Taruh sebagai app/admin/collage-templates/[id]/page.jsx
// (segmen statis "create" tetap diprioritaskan Next daripada [id], jadi tidak bentrok.)
// Jumlah "../../" di import mengikuti kedalaman folder; sesuaikan kalau berbeda.

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Button from "../../../../../components/button.jsx";
import notify from "../../../../../lib/notify.js";
import { normalizeApiError } from "../../../../../lib/api/errors.js";
import CollageTemplateForm, {
  toServerError,
} from "../../../../../components/admin/collage-template-form.jsx";
import {
  fromTemplate,
  getImportWarnings,
} from "../../../../../components/admin/collage-editor-model.js";
import {
  useAdminCollageTemplate,
  useUpdateCollageTemplate,
} from "../../../../../features/user/collage/hooks.js";

export default function AdminCollageEditPage() {
  const { id } = useParams();
  const router = useRouter();
  const { data, isLoading, isFetching, error, refetch } =
    useAdminCollageTemplate(id);
  const { mutate: updateTemplate, isPending } = useUpdateCollageTemplate(id);
  const [serverError, setServerError] = useState(null);

  useEffect(() => {
    if (!error) return;
    const apiError = normalizeApiError(error);
    notify.error(apiError.message);
  }, [error]);

  // bentuk response detail belum kulihat: dukung { data: {...} } maupun objek langsung
  const template = data?.data ?? data ?? null;

  // template (persen + bind) -> nilai awal form + model editor (piksel + toggle)
  const prepared = useMemo(() => {
    if (!template) return null;
    return {
      initial: {
        form: {
          key: template.key ?? "",
          name: template.name ?? "",
          description: template.description ?? "",
          previewUrl: template.preview_url ?? "",
          sortOrder: String(template.sort_order ?? 0),
          proRequired: !!template.pro_required,
          isActive: template.is_active !== false,
        },
        model: fromTemplate(template),
      },
      warnings: getImportWarnings(template),
    };
  }, [template]);

  const handleSubmit = (payload) => {
    setServerError(null);
    updateTemplate(payload, {
      onSuccess: () => {
        notify.success("Perubahan disimpan");
        router.replace("/admin/collage-templates");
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

  if (!prepared) {
    return (
      <div className="flex flex-col items-center gap-4 py-10">
        <p className="text-secondary/70">Template tidak bisa dimuat.</p>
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
    <CollageTemplateForm
      key={template?.id ?? id}
      mode="edit"
      initial={prepared.initial}
      warnings={prepared.warnings}
      isPending={isPending}
      serverError={serverError}
      onSubmit={handleSubmit}
      onCancel={() => router.back()}
    />
  );
}
