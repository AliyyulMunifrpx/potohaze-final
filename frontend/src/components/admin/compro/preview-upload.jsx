"use client";

// components/admin/compro-preview-upload.jsx
// Unggah gambar preview template compro dari komputer (PUT /api/admin/compro-templates/:id/preview).
//
//   <ComproPreviewUpload
//     templateId={template.id}
//     previewUrl={template.preview_url}
//     onUploaded={refetch}
//   />
//
// Berjalan langsung begitu file dipilih (terpisah dari tombol simpan form) dan butuh id
// template, jadi hanya dipakai di halaman edit. Format dan ukuran dicek di sini dengan
// aturan yang sama seperti upload di server (JPG / PNG / WebP, maks 5 MB).

import { useRef, useState } from "react";
import Button from "../../button.jsx";
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import { IMAGE_TYPES, validateImageFile } from "../../../lib/validate.js";
import { useUploadComproTemplatePreview } from "../../../features/admin/compro/hooks.js";

export default function ComproPreviewUpload({
  templateId,
  previewUrl,
  onUploaded,
}) {
  const inputRef = useRef(null);
  const { mutateAsync: uploadPreview, isPending } =
    useUploadComproTemplatePreview(templateId);

  // Gambar yang baru dipilih ditampilkan dulu selama proses unggah
  const [localUrl, setLocalUrl] = useState(null);
  const shownUrl = localUrl ?? previewUrl;

  const handleChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // supaya file yang sama bisa dipilih lagi
    if (!file || isPending) return;

    const invalid = validateImageFile(file);
    if (invalid) {
      notify.error(invalid);
      return;
    }

    const url = URL.createObjectURL(file);
    setLocalUrl(url);

    try {
      await uploadPreview(file);
      notify.success("Preview berhasil diunggah");
      await onUploaded?.();
    } catch (err) {
      const apiError = normalizeApiError(err);
      notify.error(apiError.message);
    } finally {
      URL.revokeObjectURL(url);
      setLocalUrl(null);
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-secondary/15 bg-surface p-3">
      <div className="flex flex-col gap-1">
        <h3 className="font-medium">Gambar Preview</h3>
        <p className="text-xs text-secondary/60">
          JPG, PNG, atau WebP, maksimal 5 MB. Gambar langsung tersimpan begitu
          dipilih dan form dimuat ulang, jadi simpan dulu perubahan lain sebelum
          mengunggah.
        </p>
      </div>

      <div className="flex items-center justify-center overflow-hidden rounded-xl border border-secondary/15 bg-primary p-2">
        {shownUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={shownUrl}
            alt="Preview template"
            className={
              "max-h-56 w-auto max-w-full object-contain " +
              (isPending ? "opacity-60 transition-opacity" : "")
            }
          />
        ) : (
          <p className="py-10 text-sm text-secondary/60">
            Belum ada gambar preview.
          </p>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_TYPES.join(",")}
        aria-label="Pilih gambar preview"
        className="hidden"
        onChange={handleChange}
      />

      <div className="w-full max-w-xs">
        <Button
          type="button"
          secondary
          label={
            isPending
              ? "Mengunggah..."
              : previewUrl
                ? "Ganti gambar"
                : "Unggah gambar"
          }
          disabled={isPending}
          onClick={() => inputRef.current?.click()}
        />
      </div>
    </div>
  );
}
