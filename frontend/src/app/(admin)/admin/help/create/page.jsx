"use client";

// Taruh sebagai app/admin/help/create/page.jsx
// Jumlah "../" di import mengikuti kedalaman folder; sesuaikan kalau berbeda.

import { useState } from "react";
import { useRouter } from "next/navigation";
import notify from "../../../../../lib/notify.js";
import HelpPageForm, {
  toServerError,
} from "../../../../../components/admin/help/page-form.jsx";
import {
  ADMIN_HELP_PATH,
  newBlock,
} from "../../../../../components/admin/help/blocks-model.js";
import { useCreateHelpPage } from "../../../../../features/admin/help/hooks.js";

// Halaman baru dimulai dengan satu paragraf kosong supaya editornya tidak kosong melompong.
const initial = () => ({ rows: [newBlock("paragraph")] });

export default function AdminHelpCreatePage() {
  const router = useRouter();
  const { mutate: createPage, isPending } = useCreateHelpPage();
  const [serverError, setServerError] = useState(null);
  const [start] = useState(initial);

  const handleSubmit = (payload) => {
    setServerError(null);
    createPage(payload, {
      onSuccess: () => {
        notify.success("Halaman bantuan dibuat");
        router.replace(ADMIN_HELP_PATH);
      },
      onError: (err) => {
        const info = toServerError(err);
        setServerError(info);
        notify.error(info.message);
      },
    });
  };

  return (
    <HelpPageForm
      initial={start}
      isPending={isPending}
      serverError={serverError}
      onSubmit={handleSubmit}
      onCancel={() => router.back()}
    />
  );
}
