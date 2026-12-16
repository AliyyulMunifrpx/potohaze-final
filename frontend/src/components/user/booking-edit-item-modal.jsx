"use client";

// components/user/booking-edit-item-modal.jsx
// Satu modal "Ubah" untuk tiga jenis (pasangan dari booking-add-item-modal.jsx):
//
//   <BookingEditItemModal kind="cost" open onClose bookingId item={baris additional_costs} />
//     nama hanya bisa diubah untuk biaya custom (is_custom); biaya dari master namanya
//     diubah di halaman Biaya Tambahan. Harga (price) dan catatan selalu bisa diubah.
//
//   <BookingEditItemModal kind="modal" open onClose bookingId item={baris modal} />
//     nama dan nominal (amount) bisa diubah. Tidak ada catatan.
//
//   <BookingEditItemModal kind="checklist" open onClose bookingId item={baris ceklis} />
//     hanya judul (title). Centang / batal centang dilakukan langsung di daftar ceklis.
//
// Hanya field yang berubah yang dikirim; kalau tidak ada yang berubah modal langsung tutup.

import Form from "../form.jsx";
import Input from "../input-field.jsx"; // sesuaikan path
import ResponsiveModal from "../responsive-modal.jsx";
import notify from "../../lib/notify.js";
import { normalizeApiError } from "../../lib/api/errors.js";
import { formatRupiahInput, parseRupiahInput } from "../../lib/format.js";
import {
  trim,
  maxLen,
  validateCostPrice,
  validateModalAmount,
} from "../../lib/validate.js";
import { useUpdateBookingCost } from "../../features/user/booking/additional-costs/hooks.js";
import { useUpdateBookingModalItem } from "../../features/user/booking/modal/hooks.js";
import { useUpdateBookingChecklistItem } from "../../features/user/booking/checklist/hooks.js";

const KINDS = {
  cost: {
    title: "Ubah Biaya Tambahan",
    nameKey: "name",
    nameLabel: "Nama Biaya",
    nameMax: 100,
    withAmount: true,
    amountKey: "price",
    amountLabel: "Harga",
    amountValidate: validateCostPrice,
    amountHint: "Harga hanya berlaku untuk booking ini.",
    withNote: true,
    success: "Biaya tambahan diperbarui",
  },
  modal: {
    title: "Ubah Modal",
    nameKey: "name",
    nameLabel: "Nama Modal",
    nameMax: 150,
    withAmount: true,
    amountKey: "amount",
    amountLabel: "Nominal",
    amountValidate: validateModalAmount,
    amountHint: "Nominal hanya berlaku untuk booking ini.",
    withNote: false,
    success: "Modal diperbarui",
  },
  checklist: {
    title: "Ubah Ceklis",
    nameKey: "title",
    nameLabel: "Judul Ceklis",
    nameMax: 150,
    withAmount: false,
    withNote: false,
    success: "Ceklis diperbarui",
  },
};

export default function BookingEditItemModal({
  kind = "cost",
  open,
  onClose,
  bookingId,
  item,
  onSuccess,
}) {
  const cfg = KINDS[kind];
  const { mutateAsync: updateCost } = useUpdateBookingCost();
  const { mutateAsync: updateModalItem } = useUpdateBookingModalItem();
  const { mutateAsync: updateChecklistItem } = useUpdateBookingChecklistItem();

  // Biaya dari master: nama terkunci. Item modal dan ceklis booking: selalu bisa diubah.
  const nameEditable = kind !== "cost" || Boolean(item?.is_custom);
  const currentName = item?.[cfg.nameKey] ?? "";
  const currentAmount = cfg.withAmount ? Number(item?.[cfg.amountKey]) : null;

  const handleSubmit = async (v) => {
    if (!item) return;

    // Nama / judul memakai kunci field API yang sama dengan datanya (name atau title),
    // angka dipetakan ke price (biaya) atau amount (modal).
    const changed = {};

    if (nameEditable) {
      const name = trim(v.name);
      if (name !== currentName) changed[cfg.nameKey] = name;
    }

    if (cfg.withAmount) {
      const amount = parseRupiahInput(v.amount);
      if (amount === null) {
        notify.error(`${cfg.amountLabel} tidak valid`);
        return;
      }
      if (amount !== currentAmount) changed[cfg.amountKey] = amount;
    }

    if (cfg.withNote) {
      // Kosong -> null: server menghapus catatan
      const note = trim(v.note);
      if (note !== (item.note ?? "").trim()) changed.note = note || null;
    }

    // Tidak ada yang berubah: tidak perlu memanggil server
    if (Object.keys(changed).length === 0) {
      onClose();
      return;
    }

    try {
      if (kind === "cost") {
        await updateCost({ bookingId, costId: item.id, body: changed });
      } else if (kind === "modal") {
        await updateModalItem({ bookingId, itemId: item.id, body: changed });
      } else {
        await updateChecklistItem({
          bookingId,
          itemId: item.id,
          body: changed,
        });
      }

      notify.success(cfg.success);
      (onSuccess ?? onClose)();
    } catch (err) {
      const apiError = normalizeApiError(err);
      notify.error(apiError.message);
    }
  };

  const fields = [
    nameEditable
      ? {
          name: "name",
          label: cfg.nameLabel,
          required: true,
          defaultValue: currentName,
          validate: maxLen(cfg.nameMax),
        }
      : {
          // Biaya dari master: nama terkunci
          name: "name",
          label: cfg.nameLabel,
          hint: "Nama diubah di halaman Biaya Tambahan.",
          render: () => (
            <Input
              type="text"
              name="name"
              value={currentName}
              onChange={() => {}}
              disabled
            />
          ),
        },
    ...(cfg.withAmount
      ? [
          {
            name: "amount",
            label: cfg.amountLabel,
            type: "text",
            inputMode: "numeric",
            placeholder: "Rp 50.000",
            required: true,
            defaultValue: item ? formatRupiahInput(String(currentAmount)) : "",
            format: formatRupiahInput,
            validate: cfg.amountValidate,
            hint: cfg.amountHint,
          },
        ]
      : []),
    ...(cfg.withNote
      ? [
          {
            name: "note",
            label: "Catatan",
            type: "textarea",
            placeholder: "Opsional, kosongkan untuk menghapus catatan",
            defaultValue: item?.note ?? "",
            validate: maxLen(1000),
          },
        ]
      : []),
  ];

  return (
    <ResponsiveModal open={open} onClose={onClose} title={cfg.title}>
      <Form
        key={`${kind}-${item?.id ?? "none"}`}
        columns={1}
        submitLabel="Simpan"
        cancelLabel="Batal"
        onCancel={onClose}
        onSubmit={handleSubmit}
        fields={fields}
      />
    </ResponsiveModal>
  );
}
