"use client";

// Taruh sebagai app/admin/compro-templates/[id]/page.jsx
// (segmen statis "create" tetap diprioritaskan Next daripada [id], jadi tidak bentrok.)
// Jumlah "../../" di import mengikuti kedalaman folder; sesuaikan kalau berbeda.

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Button from "../../../../../components/button.jsx";
import notify from "../../../../../lib/notify.js";
import { normalizeApiError } from "../../../../../lib/api/errors.js";
import ComproTemplateForm, {
  toServerError,
} from "../../../../../components/admin/compro/template-form.jsx";
import ComproPreviewUpload from "../../../../../components/admin/compro/preview-upload.jsx";
import {
  fromSchema,
  getSchemaImportWarnings,
} from "../../../../../components/admin/compro-schema-model.js";
import {
  useAdminComproTemplate,
  useUpdateComproTemplate,
} from "../../../../../features/admin/compro/hooks.js";

export default function AdminComproEditPage() {
  const { id } = useParams();
  const router = useRouter();
  const { data, isLoading, isFetching, error, refetch } =
    useAdminComproTemplate(id);
  const { mutate: updateTemplate, isPending } = useUpdateComproTemplate(id);
  const [serverError, setServerError] = useState(null);

  useEffect(() => {
    if (!error) return;
    const apiError = normalizeApiError(error);
    notify.error(apiError.message);
  }, [error]);

  // Body detail: { data: {...} }
  const template = data?.data ?? null;

  // template server -> nilai awal form + model builder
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
        model: fromSchema(template.schema),
      },
      warnings: getSchemaImportWarnings(template.schema),
    };
  }, [template]);

  const handleSubmit = (patch) => {
    setServerError(null);
    updateTemplate(patch, {
      onSuccess: () => {
        notify.success("Perubahan disimpan");
        router.replace("/admin/company-profile");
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
    <div className="flex flex-col gap-4">
      <ComproPreviewUpload
        templateId={template.id}
        previewUrl={template.preview_url}
        onUploaded={refetch}
      />

      {/*
        key memuat preview_url: setelah unggah, form dibuat ulang dengan nilai terbaru.
        Tanpa ini kolom preview_url di form masih berisi nilai lama, dan menyimpan form
        akan mengirim nilai lama itu sebagai "perubahan" sehingga file yang baru diunggah
        ikut terhapus di server.
      */}
      <ComproTemplateForm
        key={`${template.id}:${template.preview_url ?? ""}`}
        mode="edit"
        initial={prepared.initial}
        original={template}
        warnings={prepared.warnings}
        isPending={isPending}
        serverError={serverError}
        onSubmit={handleSubmit}
        onCancel={() => router.back()}
      />
    </div>
  );
}
