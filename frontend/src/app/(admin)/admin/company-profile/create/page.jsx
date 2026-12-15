"use client";

// Taruh sebagai app/admin/compro-templates/create/page.jsx
// Jumlah "../../" di import mengikuti kedalaman folder; sesuaikan kalau berbeda.

import { useState } from "react";
import { useRouter } from "next/navigation";
import notify from "../../../../../lib/notify.js";
import ComproTemplateForm, {
  toServerError,
} from "../../../../../components/admin/compro-template-form.jsx";
import { useCreateComproTemplate } from "../../../../../features/admin/compro/hooks.js";

export default function AdminComproCreatePage() {
  const router = useRouter();
  const { mutate: createTemplate, isPending } = useCreateComproTemplate();
  const [serverError, setServerError] = useState(null);

  const handleSubmit = (payload) => {
    setServerError(null);
    createTemplate(payload, {
      onSuccess: () => {
        notify.success("Template berhasil dibuat");
        router.replace("/admin/company-profile");
      },
      onError: (err) => {
        const info = toServerError(err);
        setServerError(info);
        notify.error(info.message);
      },
    });
  };

  return (
    <ComproTemplateForm
      isPending={isPending}
      serverError={serverError}
      onSubmit={handleSubmit}
      onCancel={() => router.back()}
    />
  );
}
