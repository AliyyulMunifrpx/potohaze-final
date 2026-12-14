"use client";

// Taruh sebagai components/admin/help-asset-uploader.jsx
// Unggah gambar ke perpustakaan gambar bantuan: nama (label admin) + file.
// PNG / WebP / JPEG, maks 3 MB; gambar yang lebih besar diperkecil dulu di browser.
// Tanpa <form>: Enter di kolom nama tidak mengunggah apa pun.
//
// props: onUploaded(asset) dipanggil setelah sukses, disabled

import { useRef, useState } from "react";
import Button from "../../button.jsx";
import Input from "../../input-field.jsx";
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import { useUploadHelpAsset } from "../../../features/admin/help/hooks.js";

const MAX_BYTES = 3 * 1024 * 1024; // batas backend
const ALLOWED = ["image/png", "image/webp", "image/jpeg"];

// Perkecil bertahap sampai di bawah batas. WebP menyimpan transparansi; browser yang tak bisa
// menyandikan WebP memberi PNG. Mengembalikan file asli kalau sudah cukup kecil.
async function shrinkToLimit(file) {
  if (file.size <= MAX_BYTES) return file;
  if (typeof createImageBitmap !== "function") return file;
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return file;
  }
  try {
    for (const maxSide of [2000, 1600, 1200, 900]) {
      const scale = Math.min(
        1,
        maxSide / Math.max(bitmap.width, bitmap.height),
      );
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas
        .getContext("2d")
        .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((resolve) =>
        canvas.toBlob(resolve, "image/webp", 0.9),
      );
      if (blob && blob.size <= MAX_BYTES) {
        const ext = blob.type === "image/webp" ? "webp" : "png";
        return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.${ext}`, {
          type: blob.type,
        });
      }
    }
  } finally {
    bitmap.close?.();
  }
  return file; // tetap besar: backend yang menolak dengan pesan jelas
}

export default function HelpAssetUploader({ onUploaded, disabled = false }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);
  const { mutateAsync: uploadAsset } = useUploadHelpAsset();

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // supaya file yang sama bisa dipilih lagi
    if (!file) return;

    if (!ALLOWED.includes(file.type)) {
      notify.error("Format gambar harus PNG, WebP, atau JPEG.");
      return;
    }
    const label = (name.trim() || file.name.replace(/\.[^.]+$/, "")).slice(
      0,
      100,
    );

    setBusy(true);
    try {
      const ready = await shrinkToLimit(file);
      const res = await uploadAsset({ name: label, file: ready });
      const asset = res?.data ?? res;
      notify.success("Gambar diunggah");
      setName("");
      onUploaded?.(asset);
    } catch (err) {
      notify.error(normalizeApiError(err).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
      <div className="min-w-0 flex-1">
        <Input
          name="help-asset-name"
          label="Nama gambar (label untuk admin)"
          placeholder="Tombol tambah booking"
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={disabled || busy}
        />
      </div>
      <div className="w-full sm:w-44">
        <Button
          type="button"
          label={busy ? "Mengunggah..." : "Pilih file & unggah"}
          disabled={disabled || busy}
          onClick={() => inputRef.current?.click()}
        />
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/webp,image/jpeg"
        className="hidden"
        onChange={handleFile}
      />
    </div>
  );
}
