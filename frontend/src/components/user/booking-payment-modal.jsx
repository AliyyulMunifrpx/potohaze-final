"use client";

import { useState } from "react";
import Form from "../form.jsx";
import ResponsiveModal from "../responsive-modal.jsx";
import ConfirmModal from "../confirm-modal.jsx";
import Button from "../button.jsx";
import Input from "../input-field.jsx";
import DateTimeField from "../datetime-field.jsx";
import { INPUT_CLASS } from "../editable-field.jsx";
import notify from "../../lib/notify.js";
import { normalizeApiError } from "../../lib/api/errors.js";
import { paymentErrorMessage } from "../../lib/api/payment-errors.js";
import {
  formatRupiah,
  formatRupiahInput,
  parseRupiahInput,
} from "../../lib/format.js";
import {
  isoToZonedLocal,
  zonedLocalToIso,
  nowLocal,
  zoneLabel,
} from "../../lib/datetime.js";
import useIsDesktop from "../../lib/use-is-desktop.js";
import {
  useCreateBookingPayment,
  useUpdateBookingPayment,
  useDeleteBookingPayment,
} from "../../features/user/booking/hooks.js";
import { maxLen } from "../../lib/validate.js";

const TYPE_OPTIONS = [
  { value: "DP", label: "DP" },
  { value: "INSTALLMENT", label: "Cicilan" },
  { value: "FULL", label: "Pelunasan" },
];

const MAX_PAID = 500_000_000;

export default function BookingPaymentModal({
  open,
  onClose,
  bookingId,
  payment,
  summary,
  dpAmount,
  timezone,
}) {
  const isDesktop = useIsDesktop();
  const isEdit = Boolean(payment);

  const createMutation = useCreateBookingPayment();
  const updateMutation = useUpdateBookingPayment();
  const deleteMutation = useDeleteBookingPayment();

  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const initialValues = {
    paid: isEdit ? String(payment.paid) : "",
    type: isEdit
      ? payment.type
      : summary?.remaining_dp > 0
        ? "DP"
        : "INSTALLMENT",
    paymentAt: isEdit
      ? isoToZonedLocal(payment.payment_at, timezone)
      : nowLocal(timezone),
    note: payment?.note ?? "",
  };

  const fillAmount =
    initialValues.type === "DP"
      ? summary?.remaining_dp
      : summary?.remaining_installment;

  const buildPayload = (v) => {
    const paid = parseRupiahInput(v.paid);
    if (!Number.isInteger(paid) || paid < 1 || paid > MAX_PAID) {
      return {
        payload: {},
        error: `Jumlah harus berupa angka bulat 1 sampai ${formatRupiah(MAX_PAID)}.`,
      };
    }

    const note = (v.note ?? "").trim();

    if (!isEdit) {
      const payload = {
        paid,
        type: v.type,
      };

      if (v.paymentAt) {
        payload.payment_at = zonedLocalToIso(v.paymentAt, timezone);
      }

      if (note) payload.note = note;

      return { payload, error: null };
    }

    const payload = {};

    if (paid !== payment.paid) {
      payload.paid = paid;
    }

    if (v.type !== payment.type) {
      payload.type = v.type;
    }

    const originalDate = isoToZonedLocal(payment.payment_at, timezone);

    if (v.paymentAt !== originalDate) {
      if (!v.paymentAt) {
        return {
          payload: {},
          error: "Isi tanggal dan jam pembayaran.",
        };
      }

      payload.payment_at = zonedLocalToIso(v.paymentAt, timezone);
    }

    if (note !== (payment.note ?? "").trim()) {
      payload.note = note === "" ? null : note;
    }

    return { payload, error: null };
  };

  const handleSubmit = async (v) => {
    if (saving) return;

    const { payload, error } = buildPayload(v);

    if (error) {
      notify.error(error);
      return;
    }

    if (isEdit && Object.keys(payload).length === 0) {
      return;
    }

    setSaving(true);

    try {
      if (isEdit) {
        await updateMutation.mutateAsync({
          bookingId,
          paymentId: payment.id,
          payload,
        });
      } else {
        await createMutation.mutateAsync({
          bookingId,
          payload,
        });
      }

      notify.success(
        isEdit
          ? "Pembayaran berhasil diperbarui."
          : "Pembayaran berhasil dicatat.",
      );

      onClose?.();
    } catch (error) {
      notify.error(
        paymentErrorMessage(error) ?? normalizeApiError(error).message,
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!payment) return;

    try {
      await deleteMutation.mutateAsync({
        bookingId,
        paymentId: payment.id,
      });

      setConfirmDelete(false);

      notify.success("Pembayaran berhasil dihapus.");

      onClose?.();
    } catch (error) {
      notify.error(
        paymentErrorMessage(error) ?? normalizeApiError(error).message,
      );
    }
  };

  const fields = [
    {
      name: "paid",
      label: "Jumlah (Rp)",
      type: "text",
      inputMode: "numeric",
      required: true,
      placeholder: "Rp 300.000",
      format: formatRupiahInput,
      validate: (value) => {
        const n = parseRupiahInput(value);
        return Number.isInteger(n) && n >= 1 && n <= MAX_PAID
          ? null
          : `Jumlah harus angka bulat 1 sampai ${formatRupiah(MAX_PAID)}.`;
      },
      // render dipertahankan hanya karena ada tombol "Isi sisa"
      render: ({ value, onChange }) => (
        <div className="flex flex-col gap-1">
          {!isEdit && fillAmount > 0 && (
            <div className="flex justify-end">
              <button
                type="button"
                disabled={saving}
                onClick={() => onChange(String(fillAmount))}
                className="cursor-pointer text-xs text-secondary/60 transition-colors hover:text-accent disabled:opacity-50"
              >
                Isi sisa {formatRupiah(fillAmount)}
              </button>
            </div>
          )}
          <Input
            type="text"
            inputMode="numeric"
            value={formatRupiahInput(value ?? "")}
            disabled={saving}
            onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
            placeholder="Rp 300.000"
            className={INPUT_CLASS}
          />
        </div>
      ),
    },
    {
      name: "type",
      label: "Tipe Pembayaran",
      type: "select",
      required: true,
      options: TYPE_OPTIONS,
      hint:
        initialValues.type === "FULL"
          ? "Pelunasan masuk jatah cicilan. DP yang belum dibayar tetap dicatat sebagai tipe DP."
          : initialValues.type === "DP" && dpAmount == null
            ? 'Booking ini belum punya DP yang diminta. Isi "DP yang Diminta" di detail booking dulu.'
            : undefined,
    },
    {
      name: "paymentAt",
      label: "Dibayar pada",
      type: "datetime-local",
      hint: `Zona waktu ${zoneLabel(timezone)}`,
    },
    {
      name: "note",
      label: "Catatan",
      type: "textarea",
      placeholder: "Contoh: transfer BCA",
      validate: maxLen(1000),
      ...(isDesktop && { span: 2 }),
    },
  ];

  return (
    <>
      <ResponsiveModal
        open={open}
        onClose={onClose}
        title={
          isEdit ? `Ubah Pembayaran ${payment.payment_no}` : "Catat Pembayaran"
        }
      >
        <div className="flex flex-col gap-4">
          {!isEdit && summary && (
            <div className="grid grid-cols-3 gap-2 rounded-xl border border-secondary/15 bg-surface p-3 text-sm">
              <div className="flex flex-col gap-1">
                <span className="text-xs text-secondary/60">Sisa tagihan</span>
                <span>{formatRupiah(summary.remaining)}</span>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-xs text-secondary/60">Sisa DP</span>
                <span>{formatRupiah(summary.remaining_dp)}</span>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-xs text-secondary/60">Sisa cicilan</span>
                <span>{formatRupiah(summary.remaining_installment)}</span>
              </div>
            </div>
          )}

          {isEdit && (
            <div className="flex justify-start">
              <Button
                type="button"
                secondary
                label="Hapus pembayaran"
                disabled={saving || deleteMutation.isPending}
                onClick={() => setConfirmDelete(true)}
              />
            </div>
          )}

          <Form
            key={`${open}-${payment?.id ?? "new"}`}
            columns={isDesktop ? 2 : 1}
            submitLabel={saving ? "Menyimpan..." : "Simpan pembayaran"}
            cancelLabel="Batal"
            onCancel={onClose}
            onSubmit={handleSubmit}
            fields={fields}
            initialValues={initialValues}
          />
        </div>
      </ResponsiveModal>

      <ConfirmModal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Hapus pembayaran?"
        message={`Pembayaran ${payment?.payment_no ?? ""} sebesar ${formatRupiah(payment?.paid ?? 0)} akan dihapus dan sisa tagihan bertambah lagi.`}
        confirmLabel="Hapus"
        busyLabel="Menghapus..."
        onConfirm={handleDelete}
      />
    </>
  );
}
