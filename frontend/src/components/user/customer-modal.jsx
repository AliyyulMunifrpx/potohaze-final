"use client";

import Form from "../form.jsx";
import ResponsiveModal from "../responsive-modal.jsx";
import notify from "../../lib/notify.js";
import useIsDesktop from "../../lib/use-is-desktop.js";
import { normalizeApiError } from "../../lib/api/errors.js";
import {
  trim,
  maxLen,
  validateEmail,
  validateWhatsapp,
} from "../../lib/validate.js";
import { useCreateCustomer } from "../../features/user/customer/hooks.js";

// Kosong -> undefined, jadi tidak ikut terkirim (hanya `name` yang wajib)
const optional = (value) => trim(value) || undefined;

export default function CustomerModal({ open, onClose }) {
  const isDesktop = useIsDesktop();
  const { mutateAsync: createCustomer } = useCreateCustomer();

  const handleSubmit = async (v) => {
    const payload = {
      name: trim(v.name),
      whatsapp: optional(v.whatsapp),
      email: optional(v.email),
      instagram: optional(v.instagram),
      address: optional(v.address),
      source: optional(v.source),
      organization: optional(v.organization),
      note: optional(v.note),
    };

    try {
      await createCustomer(payload);
      notify.success("Klien berhasil ditambahkan");
      onClose();
    } catch (err) {
      const apiError = normalizeApiError(err);
      notify.error(apiError.message);
    }
  };

  const fields = [
    { name: "name", label: "Nama", required: true, validate: maxLen(100) },
    {
      name: "whatsapp",
      label: "WhatsApp",
      type: "tel",
      placeholder: "0812-3456-7890",
      validate: validateWhatsapp,
    },
    {
      name: "email",
      label: "Email",
      type: "email",
      placeholder: "you@example.com",
      validate: validateEmail,
    },
    { name: "instagram", label: "Instagram", placeholder: "@budi.foto" },
    {
      name: "source",
      label: "Asal Klien",
      placeholder: "Instagram, teman, dll",
      validate: maxLen(100),
    },
    {
      name: "organization",
      label: "Kampus / Instansi",
      validate: maxLen(150),
    },
    {
      name: "address",
      label: "Alamat",
      type: "textarea",
      rows: 3,
      validate: maxLen(1000),
      ...(isDesktop && { span: 2 }),
    },
    {
      name: "note",
      label: "Catatan",
      type: "textarea",
      rows: 3,
      validate: maxLen(2000),
      ...(isDesktop && { span: 2 }),
    },
  ];

  return (
    <ResponsiveModal open={open} onClose={onClose} title="Klien Baru">
      <Form
        columns={isDesktop ? 2 : 1}
        submitLabel="Simpan klien"
        cancelLabel="Batal"
        onCancel={onClose}
        onSubmit={handleSubmit}
        fields={fields}
      />
    </ResponsiveModal>
  );
}
