"use client";

import { useId, useRef } from "react";
import Button from "./button.jsx";
import notify from "../lib/notify.js";
import { validateImageFile, MAX_IMAGE_BYTES } from "../lib/settings-utils.js";

/*
  Unggah / hapus gambar tunggal (foto profil, logo).

  imageUrl   gambar sekarang (null = belum ada)
  fallback   teks cadangan di kotak pratinjau (mis. inisial)
  shape      "circle" | "square"
  onUpload   async (file) => void   dipanggil setelah file lolos validasi
  onRemove   async () => void       tombol Hapus muncul kalau imageUrl ada
  busy       true selama unggah / hapus berjalan

  Kegagalan unggah ditangani pemanggil (try/catch + notify), komponen ini hanya
  memvalidasi tipe dan ukuran file sebelum dikirim.
*/
export default function ImageUploader({
  label,
  imageUrl,
  fallback = "",
  shape = "circle",
  onUpload,
  onRemove,
  busy = false,
  hint,
}) {
  const inputRef = useRef(null);
  const inputId = useId();

  const handleChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // supaya file yang sama bisa dipilih ulang
    if (!file) return;

    const error = validateImageFile(file);
    if (error) {
      notify.error(error);
      return;
    }

    await onUpload?.(file);
  };

  const rounded = shape === "circle" ? "rounded-full" : "rounded-xl";

  return (
    <div className="flex items-center gap-4">
      <div
        className={`flex size-20 shrink-0 items-center justify-center overflow-hidden bg-surface text-xl font-bold text-secondary/60 ${rounded} ${
          busy ? "animate-pulse" : ""
        }`}
      >
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- URL dari storage eksternal
          <img src={imageUrl} alt={label} className="size-full object-cover" />
        ) : (
          <span aria-hidden="true">{fallback}</span>
        )}
      </div>

      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            tabIndex={-1}
            onChange={handleChange}
          />

          <Button
            type="button"
            label={busy ? "Memproses..." : imageUrl ? "Ganti" : "Unggah"}
            className="py-2"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
          />

          {imageUrl && (
            <Button
              type="button"
              secondary
              label="Hapus"
              className="py-2"
              disabled={busy}
              onClick={() => onRemove?.()}
            />
          )}
        </div>

        <p className="text-xs text-secondary/50">
          {hint ??
            `JPEG, PNG, atau WebP, maksimal ${Math.round(MAX_IMAGE_BYTES / 1024 / 1024)} MB.`}
        </p>
      </div>
    </div>
  );
}
