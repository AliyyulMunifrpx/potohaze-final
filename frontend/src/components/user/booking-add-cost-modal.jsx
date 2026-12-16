"use client";

// components/user/booking-add-cost-modal.jsx
// Dipakai di BookingDetailModal:
//   <BookingAddCostModal
//     open={addingCost}
//     onClose={() => setAddingCost(false)}
//     bookingId={booking.id}
//     existingCostIds={existingCostIds}
//   />
//
// Dua mode:
//   "master" -> pilih jenis biaya dari halaman Biaya Tambahan (satu jenis hanya sekali per booking)
//   "custom" -> biaya khusus booking ini, cukup isi nama (tidak masuk master)

import { useEffect, useState } from "react";
import Form from "../form.jsx";
import ResponsiveModal from "../responsive-modal.jsx";
import notify from "../../lib/notify.js";
import { normalizeApiError } from "../../lib/api/errors.js";
import { formatRupiahInput, parseRupiahInput } from "../../lib/format.js";
import { trim, maxLen, validateCostPrice } from "../../lib/validate.js";
import { useAddBookingCost } from "../../features/user/booking/additional-costs/hooks.js";
import { useAdditionalCosts } from "../../features/user/additional-cost/hooks.js";

const TAB_BASE =
  "flex-1 rounded-full px-4 py-2 text-sm transition-colors enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-40";
const TAB_ACTIVE = "bg-secondary text-primary";
const TAB_IDLE = "bg-surface text-secondary enabled:hover:bg-secondary/10";

export default function BookingAddCostModal({
  open,
  onClose,
  bookingId,
  existingCostIds = [],
  onSuccess,
}) {
  const { mutateAsync: addCost } = useAddBookingCost();
  const { data: costsData, isLoading, error } = useAdditionalCosts();

  // null = otomatis: master kalau masih ada jenis yang belum dipakai, selain itu custom
  const [pickedMode, setPickedMode] = useState(null);

  useEffect(() => {
    if (!open) setPickedMode(null);
  }, [open]);

  useEffect(() => {
    if (!error) return;
    const apiError = normalizeApiError(error);
    notify.error(apiError.message);
  }, [error]);

  const used = new Set(existingCostIds);
  const options = (costsData ?? [])
    .filter((c) => !used.has(c.id))
    .map((c) => ({ value: c.id, label: c.name }));

  const hasMaster = options.length > 0;
  const mode = pickedMode ?? (hasMaster || isLoading ? "master" : "custom");
  const isCustom = mode === "custom";

  const handleSubmit = async (v) => {
    const price = parseRupiahInput(v.price);
    if (price === null) {
      notify.error("Harga tidak valid");
      return;
    }

    const note = trim(v.note);
    const body = {
      ...(isCustom
        ? { name: trim(v.name) }
        : { additional_cost_id: v.additional_cost_id }),
      price,
      ...(note && { note }),
    };

    try {
      await addCost({ bookingId, body });
      notify.success("Biaya tambahan ditambahkan");
      (onSuccess ?? onClose)();
    } catch (err) {
      const apiError = normalizeApiError(err);
      notify.error(apiError.message);
    }
  };

  const costField = isCustom
    ? {
        name: "name",
        label: "Nama Biaya",
        placeholder: "Contoh: Cetak foto 10R",
        required: true,
        validate: maxLen(100),
        hint: "Biaya khusus booking ini, tidak masuk ke halaman Biaya Tambahan. Khusus akun trial / PRO.",
      }
    : {
        name: "additional_cost_id",
        label: "Jenis Biaya",
        type: "select",
        required: true,
        placeholder: isLoading
          ? "Memuat..."
          : hasMaster
            ? "Pilih biaya"
            : "Semua jenis biaya sudah ditambahkan",
        options,
        hint: "Jenis biaya dikelola di halaman Biaya Tambahan.",
      };

  const fields = [
    costField,
    {
      name: "price",
      label: "Harga",
      type: "text",
      inputMode: "numeric",
      placeholder: "Rp 50.000",
      required: true,
      format: formatRupiahInput,
      validate: validateCostPrice,
      hint: "Harga hanya berlaku untuk booking ini.",
    },
    {
      name: "note",
      label: "Catatan",
      type: "textarea",
      placeholder: "Opsional, contoh: 10 lembar 4R",
      validate: maxLen(1000),
    },
  ];

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title="Tambah Biaya Tambahan"
    >
      <div className="flex flex-col gap-4">
        <div
          role="tablist"
          aria-label="Sumber biaya"
          className="flex gap-2 rounded-full border border-secondary/15 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={!isCustom}
            disabled={!hasMaster && !isLoading}
            onClick={() => setPickedMode("master")}
            className={`${TAB_BASE} ${!isCustom ? TAB_ACTIVE : TAB_IDLE}`}
          >
            Dari daftar
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={isCustom}
            onClick={() => setPickedMode("custom")}
            className={`${TAB_BASE} ${isCustom ? TAB_ACTIVE : TAB_IDLE}`}
          >
            Custom
          </button>
        </div>

        {/* key per mode: pindah tab mereset isian supaya tidak ada nilai nyasar */}
        <Form
          key={`${bookingId}-${mode}`}
          columns={1}
          submitLabel="Tambah biaya"
          cancelLabel="Batal"
          onCancel={onClose}
          onSubmit={handleSubmit}
          fields={fields}
        />
      </div>
    </ResponsiveModal>
  );
}
