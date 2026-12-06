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
import { useUpdateBookingWorkflow } from "../../features/booking/hooks.js";

const toLocal = (iso, timeZone) => (iso ? isoToZonedLocal(iso, timeZone) : "");

/*
  stage = satu item dari GET /bookings/:id/workflows:
  { id, deadline, finish_at, workflow: { id, name, order } }

  Hanya field yang berubah yang dikirim (PATCH minimal satu field):
    - deadline:  ISO UTC, atau null untuk mengosongkan
    - finish_at: ISO UTC = selesai, null = batal selesai
*/
export default function BookingWorkflowModal({
  open,
  onClose,
  bookingId,
  stage,
  timezone,
}) {
  const updateMutation = useUpdateBookingWorkflow();

  const [deadline, setDeadline] = useState("");
  const [done, setDone] = useState(false);
  const [finishAt, setFinishAt] = useState("");
  const [saving, setSaving] = useState(false);

  const originalDeadline = toLocal(stage?.deadline, timezone);
  const originalFinish = toLocal(stage?.finish_at, timezone);
  const originalDone = Boolean(stage?.finish_at);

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
  const buildPayload = () => {
    const payload = {};

    if (deadline !== originalDeadline) {
      payload.deadline = deadline ? zonedLocalToIso(deadline, timezone) : null;
    }

    if (!done && originalDone) {
      payload.finish_at = null;
    } else if (done && (!originalDone || finishAt !== originalFinish)) {
      if (finishAt) payload.finish_at = zonedLocalToIso(finishAt, timezone);
    }

    return payload;
  };

  const hasChanges =
    Object.keys(buildPayload()).length > 0 || (done && !finishAt);

  const handleSubmit = async () => {
    if (saving || !stage) return;

    if (done && !finishAt) {
      notify.error("Isi tanggal dan jam selesai.");
      return;
    }

    const payload = buildPayload();
    if (Object.keys(payload).length === 0) return;

    setSaving(true);

    try {
      await updateMutation.mutateAsync({
        bookingId,
        workflowBookingId: stage.id,
        payload,
      });

      notify.success("Tahap berhasil diperbarui.");
      onClose?.();
    } catch (error) {
      const apiError = normalizeApiError(error);
      notify.error(apiError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title={stage ? `Atur Tahap: ${stage.workflow.name}` : "Atur Tahap"}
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
            label={saving ? "Menyimpan..." : "Simpan"}
            disabled={!hasChanges || saving}
            onClick={handleSubmit}
          />
        </div>
      </div>
    </ResponsiveModal>
  );
}
