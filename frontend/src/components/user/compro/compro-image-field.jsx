"use client";

// Taruh di components/user/compro-image-field.jsx
// Field bertipe `image`: nilainya id foto. Foto dipilih dari galeri user atau diunggah baru
// (POST /api/company-profile/assets). Foto besar diperkecil dulu di browser (saran dokumen: lebar maks 2000 px).

import { createContext, useContext, useRef, useState } from "react";
import { IoAdd, IoClose } from "react-icons/io5";
import Button from "../../button.jsx";
import ConfirmModal from "../../confirm-modal.jsx";
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import {
  useComproAssets,
  useDeleteComproAsset,
  useUploadComproAsset,
} from "../../../features/user/compro/user-hooks.js";

const MAX_SIDE = 2000;
const MAX_BYTES = 5 * 1024 * 1024; // batas backend 5 MB
const SKIP_RESIZE_BELOW = 1.5 * 1024 * 1024;

// Peta id foto -> url. Diisi halaman (dari `assets` response compro) dan ditambah tiap kali foto dipilih / diunggah.
export const AssetUrlContext = createContext({ urls: {}, remember: () => {} });

async function shrinkImage(file) {
  if (
    !file.type.startsWith("image/") ||
    typeof createImageBitmap !== "function"
  )
    return file;
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return file; // biarkan backend yang menilai file ini
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size <= SKIP_RESIZE_BELOW) {
    bitmap.close?.();
    return file;
  }

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();

  // WebP menyimpan transparansi (logo); browser yang tak bisa menyandikan WebP memberi PNG.
  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/webp", 0.88),
  );
  if (!blob || blob.size >= file.size) return file;
  const ext = blob.type === "image/webp" ? "webp" : "png";
  return new File([blob], `${file.name.replace(/\.[^.]+$/, "")}.${ext}`, {
    type: blob.type,
  });
}

const thumbClass = "h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-primary";

export default function ComproImageField({
  field,
  value,
  onChange,
  disabled,
  error,
  label,
}) {
  const { urls, remember } = useContext(AssetUrlContext);
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const inputRef = useRef(null);

  const { data, isLoading } = useComproAssets(open);
  const { mutateAsync: uploadAsset } = useUploadComproAsset();
  const { mutateAsync: deleteAsset } = useDeleteComproAsset();
  const gallery = data?.data ?? [];
  const url = value ? urls[value] : null;

  const pick = (asset) => {
    remember(asset.id, asset.url);
    onChange(asset.id);
    setOpen(false);
  };

  // ConfirmModal mengunci tombolnya selama berjalan: pakai mutateAsync, error ditangani di sini.
  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await deleteAsset(toDelete.id);
      notify.success("Foto dihapus");
      if (toDelete.id === value) onChange(null);
    } catch (err) {
      const apiError = normalizeApiError(err);
      if (apiError.code === "ASSET_IN_USE") {
        // details: { in_draft, in_published } (lokasi `details` di body kutebak, sama seperti di tempat lain)
        const body = err?.response?.data;
        const d = body?.errors?.details ?? body?.details ?? {};
        const where = [
          d.in_draft && "draft",
          d.in_published && "halaman yang tayang",
        ]
          .filter(Boolean)
          .join(" dan ");
        notify.error(
          `Foto masih dipakai${where ? ` di ${where}` : ""}. Ganti dulu di company profile${
            d.in_published ? ", lalu publish ulang" : ""
          }.`,
        );
      } else {
        notify.error(apiError.message);
      }
    }
    setToDelete(null);
  };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // supaya file yang sama bisa dipilih lagi
    if (!file) return;
    setUploading(true);
    try {
      const ready = await shrinkImage(file);
      if (ready.size > MAX_BYTES) {
        notify.error("Foto lebih dari 5 MB. Pilih foto yang lebih kecil.");
        return;
      }
      const res = await uploadAsset(ready);
      const asset = res?.data ?? res; // bentuk response upload kuasumsikan { data: { id, url } }
      if (!asset?.id) {
        notify.error(
          "Foto terunggah, tapi id-nya tidak terbaca. Buka pemilih foto dan pilih dari galeri.",
        );
        return;
      }
      pick(asset);
    } catch (err) {
      notify.error(normalizeApiError(err).message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <p className="text-secondary">{label}</p>

      <div className="flex items-center gap-3">
        <div className={thumbClass}>
          {url ? (
            <img
              src={url}
              alt={field.label}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center p-2 text-center text-xs text-secondary/40">
              {value ? "Foto dipilih" : "Belum ada foto"}
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            secondary
            label={open ? "Tutup" : value ? "Ganti foto" : "Pilih foto"}
            disabled={disabled}
            onClick={() => setOpen((o) => !o)}
          />
          {value && (
            <Button
              type="button"
              secondary
              label="Hapus"
              className="bg-secondary/5 text-destructive"
              disabled={disabled}
              onClick={() => onChange(null)}
            />
          )}
        </div>
      </div>

      {open && (
        <div className="rounded-xl bg-primary p-3">
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            <li>
              <button
                type="button"
                disabled={disabled || uploading}
                onClick={() => inputRef.current?.click()}
                className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-secondary/50 text-secondary disabled:opacity-50"
                aria-label="Unggah foto baru"
              >
                <IoAdd className="text-2xl" />
                <span className="text-xs">
                  {uploading ? "Mengunggah..." : "Unggah"}
                </span>
              </button>
              <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleFile}
              />
            </li>
            {isLoading &&
              Array.from({ length: 4 }).map((_, i) => (
                <li
                  key={i}
                  className="aspect-square animate-pulse rounded-xl bg-secondary/10"
                />
              ))}
            {gallery.map((asset) => (
              <li key={asset.id} className="relative">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => pick(asset)}
                  className={`aspect-square w-full overflow-hidden rounded-xl border-2 ${
                    asset.id === value ? "border-accent" : "border-transparent"
                  }`}
                >
                  <img
                    src={asset.url}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </button>
                <button
                  type="button"
                  aria-label="Hapus foto dari galeri"
                  disabled={disabled}
                  onClick={() => setToDelete(asset)}
                  className="absolute right-1 top-1 rounded-full bg-secondary/70 p-1 text-surface disabled:opacity-50"
                >
                  <IoClose className="text-sm" />
                </button>
              </li>
            ))}
          </ul>
          {!isLoading && gallery.length === 0 && (
            <p className="mt-2 text-sm text-secondary/60">
              Belum ada foto. Unggah yang pertama.
            </p>
          )}
          <p className="mt-2 text-xs text-secondary/50">
            JPEG, PNG, atau WebP, maks 5 MB.
          </p>
        </div>
      )}

      <ConfirmModal
        open={Boolean(toDelete)}
        onClose={() => setToDelete(null)}
        title="Hapus foto?"
        message="Foto dihapus permanen dari galerimu. Foto yang masih dipakai di draft atau halaman yang tayang tidak bisa dihapus."
        confirmLabel="Hapus"
        onConfirm={confirmDelete}
      />

      {field.help && <p className="text-sm text-secondary/60">{field.help}</p>}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
