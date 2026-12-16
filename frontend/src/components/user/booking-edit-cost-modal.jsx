"use client";

// components/user/booking-edit-cost-modal.jsx
// Dipakai di BookingDetailModal:
//   <BookingEditCostModal
//     open={Boolean(editingCost)}
//     onClose={() => setEditingCost(null)}
//     bookingId={booking?.id}
//     cost={editingCost}          // satu elemen dari booking.additional_costs
//   />
//
// Nama hanya bisa diubah untuk biaya custom (is_custom). Biaya dari master
// namanya diubah di halaman Biaya Tambahan. Hanya field yang berubah yang dikirim.

import Form from "../form.jsx";
import Input from "../input-field.jsx"; // sesuaikan path
import ResponsiveModal from "../responsive-modal.jsx";
import notify from "../../lib/notify.js";
import { normalizeApiError } from "../../lib/api/errors.js";
import { formatRupiahInput, parseRupiahInput } from "../../lib/format.js";
import { trim, maxLen, validateCostPrice } from "../../lib/validate.js";
import { useUpdateBookingCost } from "../../features/user/booking/additional-costs/hooks.js";

export default function BookingEditCostModal({
  open,
  onClose,
  bookingId,
  cost,
  onSuccess,
}) {
  const { mutateAsync: updateCost } = useUpdateBookingCost();

  const isCustom = Boolean(cost?.is_custom);

  const handleSubmit = async (v) => {
    if (!cost) return;

    const body = {};

    if (isCustom) {
      const name = trim(v.name);
      if (name !== cost.name) body.name = name;
    }

    const price = parseRupiahInput(v.price);
    if (price === null) {
      notify.error("Harga tidak valid");
      return;
    }
    if (price !== Number(cost.price)) body.price = price;

    // Kosong -> null: server menghapus catatan
    const note = trim(v.note);
    if (note !== (cost.note ?? "").trim()) body.note = note || null;

    // Tidak ada yang berubah: tidak perlu memanggil server
    if (Object.keys(body).length === 0) {
      onClose();
      return;
    }

    try {
      await updateCost({ bookingId, costId: cost.id, body });
      notify.success("Biaya tambahan diperbarui");
      (onSuccess ?? onClose)();
    } catch (err) {
      const apiError = normalizeApiError(err);
      notify.error(apiError.message);
    }
  };

  const fields = [
    isCustom
      ? {
          name: "name",
          label: "Nama Biaya",
          required: true,
          defaultValue: cost?.name ?? "",
          validate: maxLen(100),
        }
      : {
          // Biaya dari master: nama terkunci
          name: "name",
          label: "Nama Biaya",
          hint: "Nama diubah di halaman Biaya Tambahan.",
          render: () => (
            <Input
              type="text"
              name="name"
              value={cost?.name ?? ""}
              onChange={() => {}}
              disabled
            />
          ),
        },
    {
      name: "price",
      label: "Harga",
      type: "text",
      inputMode: "numeric",
      placeholder: "Rp 50.000",
      required: true,
      defaultValue: cost ? formatRupiahInput(String(cost.price ?? "")) : "",
      format: formatRupiahInput,
      validate: validateCostPrice,
      hint: "Harga hanya berlaku untuk booking ini.",
    },
    {
      name: "note",
      label: "Catatan",
      type: "textarea",
      placeholder: "Opsional, kosongkan untuk menghapus catatan",
      defaultValue: cost?.note ?? "",
      validate: maxLen(1000),
    },
  ];

  return (
    <ResponsiveModal open={open} onClose={onClose} title="Ubah Biaya Tambahan">
      <Form
        key={cost?.id ?? "none"}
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
