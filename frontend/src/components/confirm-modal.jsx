"use client";

import { useState } from "react";
import ResponsiveModal from "./responsive-modal.jsx";
import Button from "./button.jsx";

/*
  <ConfirmModal
    open onClose title="Hapus biaya?" message="..."
    confirmLabel="Hapus"
    onConfirm={async () => { ... }}   // tangani error sendiri (notify), jangan throw
  />
  Tombol konfirmasi dikunci selama onConfirm berjalan.
*/
export default function ConfirmModal({
  open,
  onClose,
  title,
  message,
  confirmLabel = "Hapus",
  busyLabel = "Memproses...",
  onConfirm,
}) {
  const [busy, setBusy] = useState(false);

  const handleConfirm = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onConfirm?.();
    } finally {
      setBusy(false);
    }
  };

  return (
    <ResponsiveModal open={open} onClose={onClose} title={title} size="sm">
      <p className="text-secondary/80">{message}</p>

      <div className="flex gap-2 pt-6">
        <Button
          type="button"
          label={busy ? busyLabel : confirmLabel}
          disabled={busy}
          cancel
          className="w-full"
          onClick={handleConfirm}
        />
        <Button
          type="button"
          secondary
          className=" w-full bg-primary"
          label="Batal"
          disabled={busy}
          onClick={onClose}
        />
      </div>
    </ResponsiveModal>
  );
}
