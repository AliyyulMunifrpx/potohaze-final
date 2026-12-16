"use client";

// components/user/booking-modal.jsx
// Dipakai dua cara:
//   <BookingModal open onClose user />                      -> Booking Baru (seperti biasa)
//   <BookingModal open onClose user request onSuccess />    -> Terima permintaan booking
// Mode terima: data dari klien (nama, WA, sesi, jumlah orang, instansi, lokasi, jadwal) tampil terkunci,
// sisanya diisi di form yang sama dengan Booking Baru.

import { useEffect, useState } from "react";
import Form from "../../form.jsx";
import Input from "../../input-field.jsx"; // sesuaikan path
import ResponsiveModal from "../../responsive-modal.jsx";
import WhatsappLookupField from "../whatsapp-lookup-field.jsx";
import AdditionalCostsField from "./create/additional-costs-field.jsx";
import ModalItemsField from "./create/modal-items-field.jsx";
import notify from "../../../lib/notify.js";
import useIsDesktop from "../../../lib/use-is-desktop.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import {
  formatDateTime,
  formatRupiah,
  formatRupiahInput,
  parseRupiahInput,
  zonedInputToUtcIso,
  zoneLabel,
} from "../../../lib/format.js";
import {
  trim,
  maxLen,
  validateWhatsapp,
  validatePeople,
  validateDp,
  validateAdditionalCosts,
  validateModalItems,
} from "../../../lib/validate.js";
import { useCreateBooking } from "../../../features/user/booking/hooks.js";
import { useAcceptBookingRequest } from "../../../features/user/booking-requests/hooks.js";
import { usePackages } from "../../../features/user/package/hooks.js";
import { useAdditionalCosts } from "../../../features/user/additional-cost/hooks.js";
import { useModalTemplate } from "../../../features/user/modal-template/hooks.js"; // sesuaikan nama hook
import { useSubscription } from "../../../features/user/subscription/hooks.js";

/* ------------------------------ Helper ------------------------------ */

const EMPTY_LOOKUP = { customer: null, searching: false };
const FROM_REQUEST = "Dari permintaan klien";

// Permintaan sudah ditangani / hilang: tutup saja, daftar perlu dimuat ulang.
const GONE_CODES = ["REQUEST_NOT_PENDING", "BOOKING_REQUEST_NOT_FOUND"];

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

// Field terkunci berisi data klien yang sudah terdaftar / data dari permintaan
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

// Bagian payload yang sama untuk booking baru maupun terima permintaan.
// Kosong -> tidak dikirim.
function buildExtras(v) {
  const dpAmount = parseRupiahInput(v.dp_amount);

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

  return {
    ...(dpAmount !== null && { dp_amount: dpAmount }),
    ...(additionalCosts && { additional_costs: additionalCosts }),
    ...(modalItems && { modal_items: modalItems }),
  };
}

/* ------------------------------ Komponen ------------------------------ */

export default function BookingModal({
  open,
  onClose,
  user,
  request,
  onSuccess,
}) {
  const accepting = Boolean(request);
  const isDesktop = useIsDesktop();
  const timeZone = user?.timezone ?? "Asia/Jakarta";
  const { mutateAsync: createBooking } = useCreateBooking();
  const { mutateAsync: acceptRequest } = useAcceptBookingRequest();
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

  // Hasil pencarian klien dari nomor WhatsApp yang diketik (hanya mode Booking Baru)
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

  /* ------------------------------ Terima permintaan ------------------------------ */

  const handleAccept = async (v) => {
    const deadline = zonedInputToUtcIso(v.deadline, timeZone);
    const end_at = request.end_at ?? zonedInputToUtcIso(v.end_at, timeZone);

    if (!end_at || !deadline) {
      notify.error("Tanggal dan jam tidak valid");
      return;
    }
    if (new Date(end_at) <= new Date(request.start_at)) {
      notify.error("Waktu selesai harus setelah waktu mulai");
      return;
    }
    if (new Date(deadline) <= new Date(end_at)) {
      notify.error("Deadline harus setelah waktu selesai");
      return;
    }

    const note = trim(v.note);
    const clientSource = trim(v.client_source);

    // Data klien (nama, WA, sesi, jadwal, dll) dipakai server dari permintaan.
    // Catatan / asal klien / paket hanya dikirim kalau fotografer mengubahnya.
    const body = {
      photographer_name: trim(v.photographer_name),
      editor_name: trim(v.editor_name),
      deadline,
      ...(!request.end_at && { end_at }),
      ...(v.package_id &&
        v.package_id !== request.package_id && {
          package_id: v.package_id,
        }),
      ...buildExtras(v),
      ...(note && note !== (request.note ?? "").trim() && { note }),
      ...(clientSource &&
        clientSource !== (request.client_source ?? "").trim() && {
          client_source: clientSource,
        }),
    };

    try {
      await acceptRequest({ id: request.id, body });
      notify.success("Permintaan diterima dan dibuat jadi booking");
      (onSuccess ?? onClose)();
    } catch (err) {
      const apiError = normalizeApiError(err);
      if (GONE_CODES.includes(apiError.code)) {
        notify.error(
          apiError.code === "REQUEST_NOT_PENDING"
            ? "Permintaan ini sudah diterima atau ditolak."
            : "Permintaan tidak ditemukan.",
        );
        (onSuccess ?? onClose)();
        return;
      }
      if (apiError.code === "PACKAGE_NOT_FOUND") {
        notify.error(
          "Paket pada permintaan ini sudah dihapus. Pilih paket lain.",
        );
        return;
      }
      if (apiError.code === "PACKAGE_INACTIVE") {
        notify.error(
          "Paket pada permintaan ini nonaktif. Pilih paket lain, atau aktifkan dulu di halaman Paket.",
        );
        return;
      }
      if (apiError.code === "INVALID_DEADLINE") {
        notify.error("Deadline harus setelah jam selesai sesi.");
        return;
      }
      // 403 (kuota booking plan habis) dan lainnya: pesan dari server
      notify.error(apiError.message);
    }
  };

  /* ------------------------------ Booking baru ------------------------------ */

  const handleSubmit = async (v) => {
    if (accepting) return handleAccept(v);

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
      ...buildExtras(v),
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

  /* ------------------------------ Field ------------------------------ */

  const clientFields = accepting
    ? [
        lockedField("name", "Nama Klien", request.name, FROM_REQUEST),
        lockedField("whatsapp", "WhatsApp", request.whatsapp, FROM_REQUEST),
        {
          name: "client_source",
          label: "Asal Klien",
          placeholder: "Form booking",
          defaultValue: request.client_source ?? "",
          validate: maxLen(100),
          hint: "Dari jawaban klien, boleh dikoreksi. Hanya dipakai kalau nomor WA belum terdaftar sebagai klien.",
        },
      ]
    : [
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
      ];

  const sessionFields = accepting
    ? [
        lockedField(
          "session_type",
          "Jenis Sesi",
          request.session_type,
          FROM_REQUEST,
        ),
        lockedField(
          "number_of_people",
          "Jumlah Orang",
          request.number_of_people,
          FROM_REQUEST,
        ),
        lockedField(
          "university_or_agency",
          "Universitas / Instansi",
          request.university_or_agency,
          FROM_REQUEST,
        ),
        lockedField("location", "Lokasi", request.location, FROM_REQUEST),
        lockedField(
          "start_at",
          "Mulai",
          formatDateTime(request.start_at, timeZone),
          `${FROM_REQUEST} · ${zoneLabel(timeZone)}`,
        ),
        request.end_at
          ? lockedField(
              "end_at",
              "Selesai",
              formatDateTime(request.end_at, timeZone),
              FROM_REQUEST,
            )
          : {
              name: "end_at",
              label: "Selesai",
              type: "datetime-local",
              required: true,
              hint: "Klien tidak mengisi jam selesai",
            },
      ]
    : [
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
      ];

  const fields = [
    ...clientFields,
    {
      name: "package_id",
      label: "Paket",
      type: "select",
      required: true,
      ...(accepting && { defaultValue: request.package_id ?? "" }),
      placeholder: isLoading
        ? "Memuat paket..."
        : packageOptions.length
          ? "Pilih paket"
          : "Belum ada paket aktif",
      options: packageOptions,
      hint: accepting
        ? `Paket yang diminta: ${request.package_name}. Ganti kalau perlu.`
        : undefined,
    },
    ...sessionFields,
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
      hint: accepting
        ? `Harus setelah waktu selesai. Zona waktu ${zoneLabel(timeZone)}`
        : "Harus setelah waktu selesai",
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
      ...(accepting && { defaultValue: request.note ?? "" }),
      ...(isDesktop && { span: 2 }),
    },
  ];

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title={accepting ? "Terima Permintaan Booking" : "Booking Baru"}
    >
      <Form
        key={request?.id ?? "new"}
        columns={isDesktop ? 2 : 1}
        submitLabel={accepting ? "Terima & buat booking" : "Simpan booking"}
        cancelLabel="Batal"
        onCancel={onClose}
        onSubmit={handleSubmit}
        fields={fields}
      />
    </ResponsiveModal>
  );
}
