"use client";

import ResponsiveModal from "../responsive-modal.jsx";
import Form from "../form.jsx"; // sesuaikan path
import notify from "../../lib/notify.js";
import { toFormError } from "../../lib/form-errors.js";
import { useSaveGallery } from "../../features/user/gallery/hooks.js";
import {
  NO_CHANGES,
  galleryFields,
  galleryValues,
  diffGallery,
  galleryChanged,
} from "../../features/user/gallery/utils.js";

/*
  gallery = null  -> buat gallery baru (status DRAFT, klien belum melihat apa-apa)
  gallery = {...} -> ubah. Hanya quota / duration_days yang berubah yang dikirim.
*/
export default function GalleryFormModal({
  open,
  onClose,
  bookingId,
  gallery,
}) {
  const saveMutation = useSaveGallery();

  const hasSelection = (gallery?.selection?.items?.length ?? 0) > 0;
  const alreadySent = Boolean(gallery) && gallery.status !== "DRAFT";

  const handleSubmit = async (values) => {
    if (gallery && !galleryChanged(gallery, values))
      throw new Error(NO_CHANGES);

    try {
      // Server memeriksa folder-nya publik; bisa agak lama, Form menampilkan "Memproses..."
      await saveMutation.mutateAsync({
        bookingId,
        payload: diffGallery(gallery, values),
      });
    } catch (error) {
      throw toFormError(error, {
        DRIVE_LINK_NOT_PUBLIC: { field: "drive_url" },
        DRIVE_LINK_NOT_FOLDER: { field: "drive_url" },
      });
    }

    notify.success(
      gallery
        ? "Gallery diperbarui."
        : "Gallery dibuat. Klien belum melihatnya sampai Anda mengirimnya.",
    );
    onClose?.();
  };

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title={gallery ? "Ubah Gallery" : "Buat Gallery"}
    >
      {/* Dirender hanya saat terbuka, jadi isian selalu mulai dari data terbaru */}
      {open && (
        <div className="flex flex-col gap-4">
          {hasSelection && (
            <p className="rounded-lg border border-accent/40 bg-accent/10 p-3 text-sm">
              Mengganti ke folder Drive lain mengosongkan pilihan klien yang
              sudah tersimpan. Mengubah kuota atau durasi tidak menghapus
              pilihan.
            </p>
          )}

          {alreadySent && (
            <p className="text-xs text-secondary/60">
              Gallery ini sudah dikirim. Mengubah durasi menghitung ulang batas
              waktu dari tanggal kirim yang sama: menaikkannya memperpanjang,
              menurunkannya bisa langsung menutup.
            </p>
          )}

          <Form
            key={gallery?.id ?? "new"}
            fields={galleryFields()}
            initialValues={galleryValues(gallery)}
            onSubmit={handleSubmit}
            submitLabel="Simpan"
            cancelLabel="Batal"
            onCancel={onClose}
          />
        </div>
      )}
    </ResponsiveModal>
  );
}
