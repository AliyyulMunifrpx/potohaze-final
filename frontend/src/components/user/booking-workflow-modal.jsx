"use client";

import { useEffect, useState } from "react";
import ResponsiveModal from "../responsive-modal.jsx";
import Button from "../button.jsx";
import DateTimeField from "../datetime-field.jsx";
import notify from "../../lib/notify.js";
import { normalizeApiError } from "../../lib/api/errors.js";
import { formatBookingStatus } from "../../lib/format.js";
import {
  isoToZonedLocal,
  zonedLocalToIso,
  nowLocal,
  zoneLabel,
} from "../../lib/datetime.js";
import { useUpdateWorkflowStep } from "../../features/user/booking/workflow/hooks.js";
import ConfirmModal from "../confirm-modal.jsx";

const toLocal = (iso, timeZone) => (iso ? isoToZonedLocal(iso, timeZone) : "");

/*
  stage  = satu item dari GET /bookings/:id/workflows:
           { id, name, order, is_custom, deadline, finish_at, workflow: { id, name, order } | null }
           (workflow null untuk tahap custom, jadi nama selalu dari `name`, urutan dari `order`)
  stages = semua tahap booking itu (untuk memberi tahu tahap sebelumnya yang ikut selesai)

  Hanya field yang berubah yang dikirim (PATCH minimal satu field):
    - deadline:  ISO UTC, atau null untuk mengosongkan
    - finish_at: ISO UTC = selesai, null = batal selesai

  Menandai satu tahap selesai padahal tahap sebelumnya belum selesai: server yang
  menyelesaikan tahap sebelumnya itu (satu transaksi, waktu selesai = waktu server) dan
  mengembalikannya di `skipped`. Jadi cukup satu PATCH untuk tahap yang dipilih.
  Ganti nama tahap ada di modal tersendiri (BookingEditItemModal kind="workflow").
*/
export default function BookingWorkflowModal({
  open,
  onClose,
  bookingId,
  stage,
  stages,
  timezone,
}) {
  const updateMutation = useUpdateWorkflowStep();

  const [deadline, setDeadline] = useState("");
  const [done, setDone] = useState(false);
  const [finishAt, setFinishAt] = useState("");
  const [saving, setSaving] = useState(false);

  const originalDeadline = toLocal(stage?.deadline, timezone);
  const originalFinish = toLocal(stage?.finish_at, timezone);
  const originalDone = Boolean(stage?.finish_at);
  const [pendingPayload, setPendingPayload] = useState(null);

  // Tahap sebelumnya yang belum selesai menurut urutan DI BOOKING INI (termasuk tahap custom),
  // bukan urutan template. Hanya untuk konfirmasi, server yang menyelesaikannya.
  const skippedStages = (stages ?? [])
    .filter((s) => stage && s.order < stage.order && !s.finish_at)
    .sort((a, b) => a.order - b.order);

  useEffect(() => {
    if (!open || !stage) return;

    setDeadline(originalDeadline);
    setDone(originalDone);
    setFinishAt(originalFinish);
  }, [open, stage?.id]);

  const handleDoneChange = (checked) => {
    setDone(checked);
    // Mencentang: isi "selesai pada" dengan waktu sekarang (masih bisa diubah)
    if (checked && !finishAt) setFinishAt(nowLocal(timezone));
  };

  // Hitung payload dari selisih form dengan data asli
  const buildPayload = (forceDone = false) => {
    const payload = {};
    const isDone = forceDone || done;

    if (deadline !== originalDeadline) {
      payload.deadline = deadline ? zonedLocalToIso(deadline, timezone) : null;
    }

    if (!isDone && originalDone) {
      payload.finish_at = null;
    } else if (isDone && (!originalDone || finishAt !== originalFinish)) {
      if (finishAt) {
        payload.finish_at = zonedLocalToIso(finishAt, timezone);
      } else if (forceDone) {
        payload.finish_at = new Date().toISOString(); // waktu sekarang (UTC, "Z")
      }
    }

    return payload;
  };
  const hasChanges =
    Object.keys(buildPayload()).length > 0 || (done && !finishAt);

  const save = async (payload) => {
    setSaving(true);

    try {
      const result = await updateMutation.mutateAsync({
        bookingId,
        stepId: stage.id,
        body: payload,
      });

      // Tahap sebelumnya yang ikut diselesaikan server (lompat tahap)
      const skipped = result?.skipped ?? [];

      notify.success(
        skipped.length > 0
          ? `Tahap ditandai selesai, termasuk ${skipped.length} tahap sebelumnya.`
          : "Tahap berhasil diperbarui.",
      );
      setPendingPayload(null);
      onClose?.();
    } catch (error) {
      const apiError = normalizeApiError(error);
      notify.error(apiError.message);
      setPendingPayload(null);
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (forceDone = false) => {
    if (saving || !stage) return;

    if (!forceDone && done && !finishAt) {
      notify.error("Isi tanggal dan jam selesai.");
      return;
    }

    const payload = buildPayload(forceDone);
    if (Object.keys(payload).length === 0) return;

    // Lompat tahap hanya terjadi saat tahap BARU ditandai selesai. Mengubah waktu tahap
    // yang sudah selesai tidak menyentuh tahap lain, jadi tidak perlu konfirmasi.
    if (!originalDone && payload.finish_at && skippedStages.length > 0) {
      setPendingPayload(payload);
      return;
    }

    await save(payload);
  };

  return (
    <>
      <ResponsiveModal
        open={open}
        onClose={onClose}
        title={stage ? `Atur Tahap: ${stage.name}` : "Atur Tahap"}
      >
        <div className="flex flex-col gap-4">
          <label className="flex w-fit cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={done}
              disabled={saving}
              onChange={(e) => handleDoneChange(e.target.checked)}
              className="size-4 cursor-pointer accent-accent"
            />
            Tahap sudah selesai
          </label>

          <p className="-mt-2 text-xs text-secondary/50">
            Kalau semua tahap sudah selesai, status booking otomatis menjadi{" "}
            {formatBookingStatus("COMPLETED")}. Membuka kembali satu tahap
            mengembalikannya ke {formatBookingStatus("CONFIRMED")}.
          </p>

          {done && (
            <DateTimeField
              label="Selesai pada"
              value={finishAt}
              disabled={saving}
              hint={`Waktu dalam ${zoneLabel(timezone)}`}
              onChange={setFinishAt}
            />
          )}

          <DateTimeField
            label="Deadline"
            optional
            value={deadline}
            disabled={saving}
            hint={`Waktu dalam ${zoneLabel(timezone)}. Kosongkan kalau tidak ada deadline.`}
            onChange={setDeadline}
          />

          <div className="flex items-center justify-end gap-2">
            <Button
              type="button"
              secondary
              label="Batal"
              disabled={saving}
              onClick={onClose}
            />
            <Button
              type="button"
              secondary={!originalDone}
              label={saving ? "Menyimpan..." : "Simpan"}
              disabled={!hasChanges || saving}
              onClick={() => handleSubmit()}
            />
            {!originalDone && (
              <Button
                type="button"
                label={saving ? "Menyimpan..." : "Selesai"}
                disabled={saving}
                onClick={() => handleSubmit(true)}
              />
            )}
          </div>
        </div>
      </ResponsiveModal>
      <ConfirmModal
        open={pendingPayload !== null}
        onClose={() => setPendingPayload(null)}
        title="Ada tahap yang dilewati"
        message={`Tahap sebelumnya yang Anda lewati akan ikut ditandai selesai sekarang: ${skippedStages
          .map((s) => s.name)
          .join(", ")}.`}
        confirmLabel="Lanjutkan"
        busyLabel="Menyimpan..."
        onConfirm={() => save(pendingPayload)}
      />
    </>
  );
}
