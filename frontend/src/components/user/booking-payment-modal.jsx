"use client";

import { useEffect, useId, useState } from "react";
import ResponsiveModal from "../responsive-modal.jsx";
import ConfirmModal from "../confirm-modal.jsx";
import Button from "../button.jsx";
import DateTimeField from "../datetime-field.jsx";
import { INPUT_CLASS } from "../editable-field.jsx";
import notify from "../../lib/notify.js";
import { normalizeApiError } from "../../lib/api/errors.js";
import { paymentErrorMessage } from "../../lib/api/payment-errors.js";
import { formatRupiah } from "../../lib/format.js";
import {
  isoToZonedLocal,
  zonedLocalToIso,
  nowLocal,
  zoneLabel,
} from "../../lib/datetime.js";
import {
  useCreateBookingPayment,
  useUpdateBookingPayment,
  useDeleteBookingPayment,
} from "../../features/booking/hooks.js";

const TYPE_OPTIONS = [
  { value: "DP", label: "DP" },
  { value: "INSTALLMENT", label: "Cicilan" },
  { value: "FULL", label: "Pelunasan" },
];

const MAX_PAID = 500_000_000;

const emptyForm = { paid: "", type: "DP", paymentAt: "", note: "" };

/*
  payment = null  -> catat pembayaran baru
  payment = {...} -> ubah / hapus pembayaran itu
  summary         -> dari GET /payments: { total_price, paid, remaining, remaining_dp, remaining_installment }
  dpAmount        -> booking.dp_amount (null = belum ditentukan, pembayaran DP akan ditolak)
*/
export default function BookingPaymentModal({
  open,
  onClose,
  bookingId,
  payment,
  summary,
  dpAmount,
  timezone,
}) {
  const isEdit = Boolean(payment);

  const createMutation = useCreateBookingPayment();
  const updateMutation = useUpdateBookingPayment();
  const deleteMutation = useDeleteBookingPayment();

  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const paidId = useId();
  const typeId = useId();
  const noteId = useId();

  useEffect(() => {
    if (!open) return;

    if (payment) {
      setForm({
        paid: String(payment.paid),
        type: payment.type,
        paymentAt: isoToZonedLocal(payment.payment_at, timezone),
        note: payment.note ?? "",
      });
      return;
    }

    setForm({
      paid: "",
      // DP dulu kalau masih ada sisa DP, selain itu cicilan
      type: summary?.remaining_dp > 0 ? "DP" : "INSTALLMENT",
      paymentAt: nowLocal(timezone),
      note: "",
    });
  }, [open, payment?.id]);

  const setField = (key) => (value) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  // Nominal yang bisa diisi otomatis (hanya saat mencatat baru)
  const fillAmount =
    form.type === "DP" ? summary?.remaining_dp : summary?.remaining_installment;

  // Susun payload dari form. Saat edit hanya field yang berubah yang dikirim.
  const buildPayload = () => {
    const paid = Number(form.paid);

    if (!Number.isInteger(paid) || paid < 1 || paid > MAX_PAID) {
      return {
        payload: {},
        error: `Jumlah harus berupa angka bulat 1 sampai ${formatRupiah(MAX_PAID)}.`,
      };
    }

    const note = form.note.trim();

    if (!isEdit) {
      const payload = { paid, type: form.type };
      if (form.paymentAt) {
        payload.payment_at = zonedLocalToIso(form.paymentAt, timezone);
      }
      if (note) payload.note = note;
      return { payload, error: null };
    }

    const payload = {};
    if (paid !== payment.paid) payload.paid = paid;
    if (form.type !== payment.type) payload.type = form.type;

    if (form.paymentAt !== isoToZonedLocal(payment.payment_at, timezone)) {
      if (!form.paymentAt) {
        return { payload: {}, error: "Isi tanggal dan jam pembayaran." };
      }
      payload.payment_at = zonedLocalToIso(form.paymentAt, timezone);
    }

    if (note !== (payment.note ?? "").trim()) {
      payload.note = note === "" ? null : note; // null = hapus catatan
    }

    return { payload, error: null };
  };

  const { payload: draftPayload, error: draftError } = buildPayload();
  const canSubmit = isEdit
    ? Boolean(draftError) || Object.keys(draftPayload).length > 0
    : form.paid !== "";

  const handleSubmit = async () => {
    if (saving) return;

    const { payload, error } = buildPayload();
    if (error) {
      notify.error(error);
      return;
    }
    if (isEdit && Object.keys(payload).length === 0) return;

    setSaving(true);

    try {
      if (isEdit) {
        await updateMutation.mutateAsync({
          bookingId,
          paymentId: payment.id,
          payload,
        });
      } else {
        await createMutation.mutateAsync({ bookingId, payload });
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
      await deleteMutation.mutateAsync({ bookingId, paymentId: payment.id });

      setConfirmDelete(false);
      notify.success("Pembayaran berhasil dihapus.");
      onClose?.();
    } catch (error) {
      notify.error(
        paymentErrorMessage(error) ?? normalizeApiError(error).message,
      );
    }
  };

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
          {/* Sisa tagihan: hanya saat mencatat baru, karena saat edit angkanya sudah termasuk pembayaran ini */}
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

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor={paidId} className="text-xs text-secondary/60">
                Jumlah (Rp)
              </label>

              {!isEdit && fillAmount > 0 && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setField("paid")(String(fillAmount))}
                  className="cursor-pointer text-xs text-secondary/60 transition-colors hover:text-accent disabled:opacity-50"
                >
                  Isi sisa {formatRupiah(fillAmount)}
                </button>
              )}
            </div>

            <input
              id={paidId}
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_PAID}
              step={1}
              value={form.paid}
              disabled={saving}
              onChange={(e) => setField("paid")(e.target.value)}
              placeholder="Contoh: 300000"
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor={typeId} className="text-xs text-secondary/60">
              Tipe
            </label>

            <select
              id={typeId}
              value={form.type}
              disabled={saving}
              onChange={(e) => setField("type")(e.target.value)}
              className={`${INPUT_CLASS} cursor-pointer`}
            >
              {TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            {form.type === "DP" && dpAmount == null && (
              <p className="text-xs text-destructive">
                Booking ini belum punya DP yang diminta. Isi &quot;DP yang
                Diminta&quot; di detail booking dulu.
              </p>
            )}

            {form.type === "FULL" && (
              <p className="text-xs text-secondary/50">
                Pelunasan masuk jatah cicilan. DP yang belum dibayar tetap
                dicatat sebagai tipe DP.
              </p>
            )}
          </div>

          <DateTimeField
            label="Dibayar pada"
            value={form.paymentAt}
            disabled={saving}
            hint={`Waktu dalam ${zoneLabel(timezone)}`}
            onChange={setField("paymentAt")}
          />

          <div className="flex flex-col gap-1">
            <label htmlFor={noteId} className="text-xs text-secondary/60">
              Catatan
            </label>

            <textarea
              id={noteId}
              rows={2}
              maxLength={1000}
              value={form.note}
              disabled={saving}
              onChange={(e) => setField("note")(e.target.value)}
              placeholder="Contoh: transfer BCA"
              className={`${INPUT_CLASS} resize-y`}
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <div>
              {isEdit && (
                <Button
                  type="button"
                  secondary
                  label="Hapus"
                  disabled={saving || deleteMutation.isPending}
                  onClick={() => setConfirmDelete(true)}
                />
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                secondary
                label="Batal"
                disabled={saving}
                onClick={onClose}
              />
              <Button
                type="button"
                label={saving ? "Menyimpan..." : "Simpan"}
                disabled={!canSubmit || saving}
                onClick={handleSubmit}
              />
            </div>
          </div>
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
