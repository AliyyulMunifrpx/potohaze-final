"use client";

// Taruh di components/collage/collage-asset-uploader.jsx
// Upload gambar ke perpustakaan (POST /api/admin/collage-assets): gambar dekorasi dan foto contoh slot.
// Komponen ini hidup DI DALAM <form> template, jadi tidak boleh memakai <form> sendiri.

import { useId, useRef, useState } from "react";
import Input from "../input-field.jsx";
import Button from "../button.jsx";
import notify from "../../lib/notify.js";
import { normalizeApiError } from "../../lib/api/errors.js";
import { useUploadCollageAsset } from "../../features/user/collage/hooks.js";

const MAX_BYTES = 2 * 1024 * 1024; // sama dengan batas backend (2 MB)
const ALLOWED = ["image/png", "image/webp", "image/jpeg"];

// Perkecil sisi terpanjang ke `maxDimension` lalu simpan sebagai JPEG. Foto kamera sering 5-10 MB,
// jauh di atas batas 2 MB, padahal untuk foto contoh ukuran segini sudah lebih dari cukup.
async function shrinkToJpeg(file, maxDimension) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = url;
    });
    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.85),
    );
    if (!blob) throw new Error("toBlob gagal");
    return new File([blob], "sample.jpg", { type: "image/jpeg" });
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * props:
 *  - onUploaded(asset): dipanggil setelah berhasil, asset = { id, name, url, ... }
 *  - prefix: awalan nama (mis. "Contoh: ") untuk membedakan peran gambar di perpustakaan
 *  - maxDimension: kalau diisi, gambar diperkecil dan dijadikan JPEG sebelum diunggah
 *  - defaultName: nama yang dipakai kalau kolom nama dikosongkan (membuat nama jadi opsional)
 *  - title: teks petunjuk di atas kotak
 */
export default function AssetUploader({
  onUploaded,
  prefix = "",
  maxDimension,
  defaultName,
  title,
}) {
  const { mutate: upload, isPending } = useUploadCollageAsset();
  const [name, setName] = useState("");
  const [file, setFile] = useState(null);
  const [shrinking, setShrinking] = useState(false);
  const fileRef = useRef(null);
  const uid = useId(); // id unik per uploader (halaman bisa punya beberapa)
  const busy = isPending || shrinking;

  const submit = async () => {
    if (busy) return;
    const label = name.trim() || defaultName || "";
    if (!label) {
      notify.error("Nama gambar wajib diisi");
      return;
    }
    if (!file) {
      notify.error("Pilih file gambar dulu");
      return;
    }

    let toSend = file;
    if (maxDimension) {
      setShrinking(true);
      try {
        toSend = await shrinkToJpeg(file, maxDimension);
      } catch {
        notify.error("Gambar tidak bisa dibaca. Coba format JPEG atau PNG.");
        return;
      } finally {
        setShrinking(false);
      }
    } else if (!ALLOWED.includes(file.type)) {
      // pengecekan di sini hanya kemudahan; backend tetap memeriksa tipe dari isi file
      notify.error("Gambar harus PNG, WebP, atau JPEG");
      return;
    }
    if (toSend.size > MAX_BYTES) {
      notify.error("Ukuran gambar maksimal 2 MB");
      return;
    }

    upload(
      { name: `${prefix}${label}`.slice(0, 100), file: toSend },
      {
        onSuccess: (res) => {
          const asset = res?.data ?? res;
          notify.success("Gambar berhasil diunggah");
          setName("");
          setFile(null);
          if (fileRef.current) fileRef.current.value = "";
          onUploaded?.(asset);
        },
        onError: (err) => {
          const apiError = normalizeApiError(err);
          notify.error(apiError.message);
        },
      },
    );
  };

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-dashed border-secondary/40 p-3">
      <p className="text-xs text-secondary/70">
        {title ??
          "Upload gambar baru (PNG / WebP / JPEG, maks 2 MB; pakai PNG / WebP untuk latar transparan)"}
      </p>
      <div className="flex flex-wrap items-end gap-2">
        <Input
          name={`asset-name-${uid}`}
          label={`Nama gambar${defaultName ? " (opsional)" : ""}`}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            // Enter tidak boleh mengirim form template, dan juga tidak mengupload:
            // upload hanya lewat tombol Upload supaya tidak ada file nyasar ke storage
            if (e.key === "Enter") e.preventDefault();
          }}
          placeholder={defaultName ?? "Daun pojok kiri"}
          disabled={busy}
          wrapperClassName="min-w-[160px] flex-1"
        />
        <Input
          ref={fileRef}
          type="file"
          accept={maxDimension ? "image/*" : "image/png,image/webp,image/jpeg"}
          disabled={busy}
          label={"Pilih Foto"}
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
        <Button
          type="button"
          onClick={submit}
          disabled={busy}
          label={
            shrinking ? "Memproses..." : isPending ? "Mengunggah..." : "Upload"
          }
        />
      </div>
    </div>
  );
}
