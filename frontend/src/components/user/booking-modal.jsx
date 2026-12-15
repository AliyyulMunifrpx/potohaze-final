"use client";

import { useEffect, useState } from "react";
import Form from "../form.jsx";
import Input from "../input-field.jsx"; // sesuaikan path
import ResponsiveModal from "../responsive-modal.jsx";
import WhatsappLookupField from "./whatsapp-lookup-field.jsx";
import AdditionalCostsField from "./booking/additional-costs-field.jsx";
import ModalItemsField from "./booking/modal-items-field.jsx";
import notify from "../../lib/notify.js";
import useIsDesktop from "../../lib/use-is-desktop.js";
import { normalizeApiError } from "../../lib/api/errors.js";
import {
  formatRupiah,
  formatRupiahInput,
  parseRupiahInput,
  zonedInputToUtcIso,
  zoneLabel,
} from "../../lib/format.js";
import {
  trim,
  maxLen,
  validateWhatsapp,
  validatePeople,
  validateDp,
  validateAdditionalCosts,
  validateModalItems,
} from "../../lib/validate.js";
import { useCreateBooking } from "../../features/user/booking/hooks.js";
import { usePackages } from "../../features/user/package/hooks.js";
import { useAdditionalCosts } from "../../features/user/additional-cost/hooks.js";
import { useModalTemplate } from "../../features/user/modal-template/hooks.js"; // sesuaikan nama hook
import { useSubscription } from "../../features/user/subscription/hooks.js";

/* ------------------------------ Helper ------------------------------ */

const EMPTY_LOOKUP = { customer: null, searching: false };

function toPackageOptions(data) {
  const list = Array.isArray(data) ? data : (data?.items ?? []);

  return list
    .filter((pkg) => pkg.is_active !== false)
    .map((pkg) => ({
      value: pkg.id,
      label:
        pkg.price != null && Number.isFinite(Number(pkg.price))
          ? `${pkg.name} · ${formatRupiah(Number(pkg.price))}`
          : pkg.name,
    }));
}

// Field terkunci berisi data klien yang sudah terdaftar
const lockedField = (name, label, value, hint) => ({
  name,
  label,
  hint,
  render: () => (
    <Input
      type="text"
      name={name}
      value={value ?? ""}
      onChange={() => {}}
      disabled
    />
  ),
});

/* ------------------------------ Komponen ------------------------------ */

export default function BookingModal({ open, onClose, user }) {
  const isDesktop = useIsDesktop();
  const timeZone = user?.timezone ?? "Asia/Jakarta";
  const { mutateAsync: createBooking } = useCreateBooking();
  const { data: packagesData, isLoading, error } = usePackages(open);
  const {
    data: costsData,
    isLoading: costsLoading,
    error: costsError,
  } = useAdditionalCosts();
  const {
    data: templateData,
    isLoading: templateLoading,
    error: templateError,
  } = useModalTemplate();
  const { data: subscription } = useSubscription();

  // limits.booking_modal_item: null = tanpa batas, 0 = akun free tidak boleh
  // menambah item modal custom. Belum termuat -> dianggap boleh (server yang
  // menolak kalau ternyata akun free).
  const canAddCustomModal = subscription?.limits?.booking_modal_item !== 0;

  // Hasil pencarian klien dari nomor WhatsApp yang diketik
  const [lookup, setLookup] = useState(EMPTY_LOOKUP);
  const customer = lookup.customer;

  useEffect(() => {
    if (!open) setLookup(EMPTY_LOOKUP);
  }, [open]);

  useEffect(() => {
    if (!error) return;
    const apiError = normalizeApiError(error);
    notify.error(apiError.message);
  }, [error]);

  useEffect(() => {
    if (!costsError) return;
    const apiError = normalizeApiError(costsError);
    notify.error(apiError.message);
  }, [costsError]);

  useEffect(() => {
    if (!templateError) return;
    const apiError = normalizeApiError(templateError);
    notify.error(apiError.message);
  }, [templateError]);

  const packageOptions = toPackageOptions(packagesData);
  const costOptions = costsData ?? [];
  const modalTemplate = [...(templateData ?? [])].sort(
    (a, b) => a.order - b.order,
  );

  const handleSubmit = async (v) => {
    if (lookup.searching) {
      notify.error("Sedang mencari data klien, coba lagi sebentar");
      return;
    }

    const start_at = zonedInputToUtcIso(v.start_at, timeZone);
    const end_at = zonedInputToUtcIso(v.end_at, timeZone);
    const deadline = zonedInputToUtcIso(v.deadline, timeZone);

    if (!start_at || !end_at || !deadline) {
      notify.error("Tanggal dan jam tidak valid");
      return;
    }
    if (new Date(end_at) <= new Date(start_at)) {
      notify.error("Waktu selesai harus setelah waktu mulai");
      return;
    }
    if (new Date(deadline) <= new Date(end_at)) {
      notify.error("Deadline harus setelah waktu selesai");
      return;
    }

    // Klien terdaftar -> hanya customer_id (name / whatsapp / client_source
    // dilarang dikirim bersamaan). Pengecualian: klien itu belum punya asal
    // klien, jadi dikirim lewat nomor WA + asal klien. `name` TIDAK boleh
    // dikirim kalau nomornya sudah dimiliki klien. Klien baru: name wajib.
    const clientPayload = customer?.source
      ? { customer_id: customer.id }
      : customer
        ? {
            whatsapp: customer.whatsapp,
            client_source: trim(v.client_source),
          }
        : {
            name: trim(v.name),
            whatsapp: trim(v.whatsapp),
            client_source: trim(v.client_source),
          };

    const note = trim(v.note);
    const dpAmount = parseRupiahInput(v.dp_amount);

    // Kosong -> tidak dikirim
    const additionalCosts =
      Array.isArray(v.additional_costs) && v.additional_costs.length > 0
        ? v.additional_costs.map((row) => ({
            additional_cost_id: row.additional_cost_id,
            price: parseRupiahInput(row.price),
            ...(trim(row.note) && { note: trim(row.note) }),
          }))
        : undefined;

    // Array = daftar modal yang dikirim (termasuk [] = booking tanpa modal).
    // Belum disentuh ("") = tidak dikirim, server menyalin template.
    const modalItems = Array.isArray(v.modal_items)
      ? v.modal_items.map((row) => ({
          name: trim(row.name),
          amount: parseRupiahInput(row.amount),
        }))
      : undefined;

    const payload = {
      ...clientPayload,
      package_id: v.package_id,
      number_of_people: Number(v.number_of_people),
      session_type: trim(v.session_type),
      university_or_agency: trim(v.university_or_agency),
      start_at,
      end_at,
      location: trim(v.location),
      photographer_name: trim(v.photographer_name),
      editor_name: trim(v.editor_name),
      deadline,
      ...(dpAmount !== null && { dp_amount: dpAmount }),
      ...(additionalCosts && { additional_costs: additionalCosts }),
      ...(modalItems && { modal_items: modalItems }),
      ...(note && { note }),
    };

    try {
      await createBooking(payload);
      notify.success("Booking berhasil dibuat");
      onClose();
    } catch (err) {
      const apiError = normalizeApiError(err);
      notify.error(apiError.message);
    }
  };

  const fields = [
    {
      name: "whatsapp",
      label: "WhatsApp",
      required: true,
      validate: validateWhatsapp,
      hint: lookup.searching
        ? "Mencari klien..."
        : customer
          ? `Klien terdaftar: ${customer.name}. Data klien dipakai.`
          : "Kalau nomor sudah terdaftar, data klien otomatis dipakai",
      render: ({ value, error, onChange }) => (
        <WhatsappLookupField
          value={value}
          error={error}
          onChange={onChange}
          onLookup={setLookup}
        />
      ),
    },
    customer
      ? lockedField("name", "Nama Klien", customer.name, "Dari data klien")
      : {
          name: "name",
          label: "Nama Klien",
          required: true,
          validate: maxLen(100),
        },
    customer?.source
      ? lockedField(
          "client_source",
          "Asal Klien",
          customer.source,
          "Dari data klien",
        )
      : {
          name: "client_source",
          label: "Asal Klien",
          placeholder: "Instagram, referral, dll",
          required: true,
          validate: maxLen(100),
          hint: customer
            ? "Klien ini belum punya asal klien, isi di sini"
            : undefined,
        },
    {
      name: "package_id",
      label: "Paket",
      type: "select",
      required: true,
      placeholder: isLoading
        ? "Memuat paket..."
        : packageOptions.length
          ? "Pilih paket"
          : "Belum ada paket aktif",
      options: packageOptions,
    },
    {
      name: "session_type",
      label: "Jenis Sesi",
      placeholder: "Wisuda, prewedding, dll",
      required: true,
      validate: maxLen(100),
    },
    {
      name: "number_of_people",
      label: "Jumlah Orang",
      type: "number",
      required: true,
      validate: validatePeople,
    },
    {
      name: "university_or_agency",
      label: "Universitas / Instansi",
      required: true,
      validate: maxLen(150),
    },
    {
      name: "location",
      label: "Lokasi",
      required: true,
      validate: maxLen(255),
    },
    {
      name: "start_at",
      label: "Mulai",
      type: "datetime-local",
      required: true,
      hint: `Zona waktu ${zoneLabel(timeZone)}`,
    },
    {
      name: "end_at",
      label: "Selesai",
      type: "datetime-local",
      required: true,
    },
    {
      name: "photographer_name",
      label: "Fotografer",
      required: true,
      validate: maxLen(100),
    },
    {
      name: "editor_name",
      label: "Editor",
      required: true,
      validate: maxLen(100),
    },
    {
      name: "deadline",
      label: "Deadline",
      type: "datetime-local",
      required: true,
      hint: "Harus setelah waktu selesai",
    },
    {
      name: "dp_amount",
      label: "DP yang Diminta",
      type: "text",
      inputMode: "numeric",
      placeholder: "Rp 200.000",
      format: formatRupiahInput,
      hint: "Opsional, tidak boleh lebih dari total",
      validate: validateDp,
    },
    {
      name: "additional_costs",
      label: "Biaya Tambahan",
      defaultValue: [],
      validate: validateAdditionalCosts,
      hint: "Opsional. Harga diisi per booking.",
      render: ({ value, onChange }) => (
        <AdditionalCostsField
          value={value}
          onChange={onChange}
          options={costOptions}
          loading={costsLoading}
        />
      ),
      ...(isDesktop && { span: 2 }),
    },
    {
      name: "modal_items",
      label: "Modal",
      validate: validateModalItems,
      hint: canAddCustomModal
        ? "Otomatis dari template modal. Ubah nominal atau hapus item kalau perlu."
        : "Dari template modal. Akun free hanya bisa mengubah nominal atau menghapus item.",
      render: ({ value, onChange }) => (
        <ModalItemsField
          value={value}
          onChange={onChange}
          template={modalTemplate}
          loading={templateLoading}
          canAddCustom={canAddCustomModal}
        />
      ),
      ...(isDesktop && { span: 2 }),
    },
    {
      name: "note",
      label: "Catatan",
      type: "textarea",
      validate: maxLen(5000),
      ...(isDesktop && { span: 2 }),
    },
  ];

  return (
    <ResponsiveModal open={open} onClose={onClose} title="Booking Baru">
      <Form
        columns={isDesktop ? 2 : 1}
        submitLabel="Simpan booking"
        cancelLabel="Batal"
        onCancel={onClose}
        onSubmit={handleSubmit}
        fields={fields}
      />
    </ResponsiveModal>
  );
}
