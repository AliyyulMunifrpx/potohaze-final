"use client";

import { useEffect, useState } from "react";
import ResponsiveModal from "../responsive-modal.jsx";
import Button from "../button.jsx";
import DateTimeField from "../datetime-field.jsx";
import notify from "../../lib/notify.js";
import { normalizeApiError } from "../../lib/api/errors.js";
import {
  isoToZonedLocal,
  zonedLocalToIso,
  localToMs,
  shiftLocal,
  zoneLabel,
} from "../../lib/datetime.js";
import { useUpdateBooking } from "../../features/user/booking/hooks.js";

const HOUR = 60 * 60 * 1000;

const toLocal = (iso, timeZone) => (iso ? isoToZonedLocal(iso, timeZone) : "");

export default function BookingRescheduleModal({
  open,
  onClose,
  booking,
  timezone,
}) {
  const updateMutation = useUpdateBooking();

  const [form, setForm] = useState({ start: "", end: "", deadline: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !booking) return;

    setForm({
      start: toLocal(booking.start_at, timezone),
      end: toLocal(booking.end_at, timezone),
      deadline: toLocal(booking.deadline, timezone),
    });
  }, [open, booking?.id]);

  if (!booking) return null;

  const original = {
    start: toLocal(booking.start_at, timezone),
    end: toLocal(booking.end_at, timezone),
    deadline: toLocal(booking.deadline, timezone),
  };

  const timeChanged =
    form.start !== original.start || form.end !== original.end;
  const deadlineChanged = form.deadline !== original.deadline;
  const hasChanges = timeChanged || deadlineChanged;

  // Geser jam mulai -> jam selesai ikut bergeser (durasi sesi tetap)
  const handleStartChange = (value) => {
    setForm((prev) => {
      if (!value) return { ...prev, start: value };

      let end = prev.end;
      if (prev.start && prev.end) {
        end = shiftLocal(prev.end, localToMs(value) - localToMs(prev.start));
      } else if (!prev.end) {
        end = shiftLocal(value, 2 * HOUR);
      }

      return { ...prev, start: value, end };
    });
  };

  const handleSubmit = async () => {
    if (saving || !hasChanges) return;

    if (!form.start || !form.end) {
      notify.error("Tanggal dan jam mulai serta selesai wajib diisi.");
      return;
    }

    if (localToMs(form.end) <= localToMs(form.start)) {
      notify.error("Jam selesai harus setelah jam mulai.");
      return;
    }

    if (form.deadline && localToMs(form.deadline) <= localToMs(form.end)) {
      notify.error(
        "Deadline harus setelah jam selesai. Ubah deadline juga kalau jadwal dimundurkan.",
      );
      return;
    }

    // Server wajib menerima offset, jadi semua dikirim sebagai ISO UTC.
    // Mulai dan selesai selalu dikirim berpasangan supaya validasinya utuh.
    const payload = {};

    if (timeChanged) {
      payload.start_at = zonedLocalToIso(form.start, timezone);
      payload.end_at = zonedLocalToIso(form.end, timezone);
    }

    if (deadlineChanged) {
      payload.deadline = form.deadline
        ? zonedLocalToIso(form.deadline, timezone)
        : null;
    }

    setSaving(true);

    try {
      await updateMutation.mutateAsync({ id: booking.id, payload });
      notify.success("Jadwal booking berhasil diperbarui.");
      onClose?.();
    } catch (error) {
      const apiError = normalizeApiError(error);
      notify.error(apiError.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ResponsiveModal open={open} onClose={onClose} title="Reschedule Booking">
      <div className="flex flex-col gap-4">
        <p className="text-sm text-secondary/70">
          Waktu dalam {zoneLabel(timezone)}. Jam selesai ikut bergeser saat jam
          mulai diubah.
        </p>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <DateTimeField
            label="Mulai"
            value={form.start}
            disabled={saving}
            onChange={handleStartChange}
          />

          <DateTimeField
            label="Selesai"
            value={form.end}
            min={form.start || undefined}
            disabled={saving}
            onChange={(value) => setForm((prev) => ({ ...prev, end: value }))}
          />
        </div>

        <DateTimeField
          label="Deadline"
          optional
          value={form.deadline}
          min={form.end || undefined}
          disabled={saving}
          hint="Harus setelah jam selesai. Kosongkan kalau tidak ada deadline."
          onChange={(value) =>
            setForm((prev) => ({ ...prev, deadline: value }))
          }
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
            label={saving ? "Menyimpan..." : "Simpan Jadwal"}
            disabled={!hasChanges || saving}
            onClick={handleSubmit}
          />
        </div>
      </div>
    </ResponsiveModal>
  );
}
