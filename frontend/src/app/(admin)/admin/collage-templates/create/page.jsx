"use client";

// Taruh sebagai app/admin/collage-templates/create/page.jsx
// Jumlah "../../" di import mengikuti kedalaman folder; sesuaikan kalau berbeda.
// Form-nya ada di components/collage/collage-template-form.jsx (dipakai juga oleh halaman edit).

import { useState } from "react";
import { useRouter } from "next/navigation";
import notify from "../../../../../lib/notify.js";
import CollageTemplateForm, {
  toServerError,
} from "../../../../../components/admin/collage-template-form.jsx";
import { useCreateCollageTemplate } from "../../../../../features/user/collage/hooks.js";

export default function AdminCollageCreatePage() {
  const router = useRouter();
  const { mutate: createTemplate, isPending } = useCreateCollageTemplate();
  const [serverError, setServerError] = useState(null);

  const handleSubmit = (payload) => {
    setServerError(null);
    createTemplate(payload, {
      onSuccess: () => {
        notify.success("Template berhasil dibuat");
        router.replace("/admin/collage-templates");
      },
      onError: (err) => {
        const info = toServerError(err);
        setServerError(info);
        notify.error(info.message);
      },
    });
  };

  return (
    <CollageTemplateForm
      mode="create"
      isPending={isPending}
      serverError={serverError}
      onSubmit={handleSubmit}
      onCancel={() => router.back()}
    />
  );
}
