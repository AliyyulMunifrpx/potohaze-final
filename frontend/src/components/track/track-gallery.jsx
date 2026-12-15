"use client";

import { useEffect, useState } from "react";
import { IoCheckmark } from "react-icons/io5";
import Button from "../button.jsx";
import notify from "../../lib/notify.js";
import { normalizeApiError } from "../../lib/api/errors.js";
import { whatsappUrl } from "../../lib/format.js";
import {
  useDriveImages,
  useSaveSelection,
} from "../../features/public/tracking/hooks.js";
import {
  driveApiKey,
  thumbSrc,
  thumbnailUrl,
} from "../../features/user/gallery/drive-api.js";
import {
  deadlineText,
  selectionLimit,
  toggleSelection,
  selectionDirty,
  selectionIds,
  clientSelectionText,
} from "../../features/user/gallery/utils.js";

// Jumlah foto yang ditampilkan sekaligus. Membatasi request thumbnail bersamaan
// ke Google supaya tidak kena 429 (Too Many Requests).
const PAGE_SIZE = 24;

/*
  Thumbnail foto Drive: coba thumbnailLink resmi dari API dulu (langsung ke lh3),
  lalu URL lama sebagai cadangan. Kalau dua-duanya gagal, tampilkan teks untuk
  mencoba lagi. Ada di dalam <button> pemilih foto, jadi klik coba lagi tidak
  boleh ikut memilih foto.
*/
function DriveThumb({ file, width = 300 }) {
  const sources = [thumbSrc(file, width), thumbnailUrl(file.id, width)];
  const [i, setI] = useState(0);
  const [tries, setTries] = useState(0);

  if (i >= sources.length) {
    return (
      <span
        onClick={(e) => {
          e.stopPropagation(); // jangan ikut memilih foto
          setI(0);
          setTries((t) => t + 1);
        }}
        className="flex size-full cursor-pointer items-center justify-center bg-secondary/10 p-2 text-center text-xs text-secondary/60"
      >
        Gagal dimuat. Ketuk untuk coba lagi
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- gambar dari Google Drive
    <img
      key={`${i}-${tries}`}
      referrerPolicy="no-referrer"
      src={sources[i]}
      alt=""
      loading="lazy"
      onError={() => setI((n) => n + 1)}
      className="size-full object-cover"
    />
  );
}

/*
  Bagian pilih foto di halaman klien (/track/[token]).

  gallery = data.gallery dari GET /public/tracking/:token (tidak pernah null di sini).
  OPEN    : foto dari folder Drive publik, klien menandai, lalu menyimpan. Menyimpan
            mengganti seluruh pilihan sebelumnya.
  EXPIRED : link Drive sudah hilang dari respons, pilihan tersimpan tetap terlihat.
*/
export default function TrackGallery({
  token,
  gallery,
  timezone,
  clientName,
  whatsapp,
}) {
  const isOpen = gallery.status === "OPEN";
  const saved = gallery.selection?.items ?? [];
  const limit = selectionLimit(gallery.quota);

  const [selected, setSelected] = useState(saved);
  const [view, setView] = useState("all"); // all | selected
  const [shown, setShown] = useState(PAGE_SIZE);

  const saveMutation = useSaveSelection(token);
  const images = useDriveImages(isOpen ? gallery.drive_folder_id : null);

  // Setelah tersimpan (atau dimuat ulang), pilihan lokal mengikuti yang tersimpan
  useEffect(() => {
    setSelected(gallery.selection?.items ?? []);
  }, [gallery.selection?.updated_at]);

  // Ganti tampilan = mulai lagi dari halaman pertama
  useEffect(() => {
    setShown(PAGE_SIZE);
  }, [view]);

  const ids = selectionIds(selected);
  const dirty = selectionDirty(saved, selected);
  const hasKey = Boolean(driveApiKey());

  const files = images.data ?? [];
  const fileIds = new Set(files.map((file) => file.id));
  const missing = images.data
    ? selected.filter((item) => !fileIds.has(item.id)).length
    : 0;
  const visible =
    view === "selected" ? files.filter((file) => ids.has(file.id)) : files;
  const page = visible.slice(0, shown);

  const waUrl =
    whatsapp && saved.length > 0
      ? whatsappUrl(whatsapp, clientSelectionText({ clientName, items: saved }))
      : null;

  const handleToggle = (file) => {
    // Server hanya menerima { id, name }, jadi field thumb tidak ikut disimpan
    const result = toggleSelection(
      selected,
      { id: file.id, name: file.name },
      limit,
    );

    if (result.blocked) {
      notify.error(`Anda sudah memilih ${limit} foto, batas maksimal.`);
      return;
    }
    setSelected(result.list);
  };

  const handleRemove = (id) =>
    setSelected((prev) => prev.filter((item) => item.id !== id));

  const handleSave = async () => {
    try {
      await saveMutation.mutateAsync({ items: selected });
      notify.success("Pilihan foto tersimpan.");
    } catch (error) {
      notify.error(normalizeApiError(error).message);
    }
  };

  const openWhatsapp = () =>
    window.open(waUrl, "_blank", "noopener,noreferrer");

  return (
    <section className="flex flex-col gap-3 rounded-xl bg-primary p-4">
      <div className="flex flex-col gap-1">
        <h2 className="font-medium">Pilih foto</h2>

        {isOpen ? (
          <p className="text-sm text-secondary/70">
            Pilih sampai {deadlineText(gallery.select_until, timezone)}.{" "}
            {gallery.quota === null
              ? "Boleh memilih berapa pun (maksimal 500 foto)."
              : `Kuota ${gallery.quota} foto.`}
          </p>
        ) : (
          <p className="text-sm text-secondary/70">
            Waktu memilih sudah berakhir pada{" "}
            {deadlineText(gallery.select_until, timezone)}.
            {saved.length > 0
              ? " Pilihan Anda yang tersimpan tetap terlihat."
              : ""}
          </p>
        )}
      </div>

      {isOpen && (
        <>
          {gallery.drive_url && (
            <a
              href={gallery.drive_url}
              target="_blank"
              rel="noopener noreferrer"
              className="w-fit text-sm text-accent hover:underline"
            >
              Buka folder di Google Drive
            </a>
          )}

          {!hasKey ? (
            <p className="rounded-lg border border-secondary/15 bg-surface p-3 text-sm">
              Foto belum bisa ditampilkan di halaman ini. Buka folder di Google
              Drive untuk melihat fotonya, lalu hubungi studio untuk menyebutkan
              pilihan Anda.
            </p>
          ) : images.isLoading ? (
            <div
              aria-busy="true"
              className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4"
            >
              {Array.from({ length: 8 }).map((_, i) => (
                <div
                  key={i}
                  className="aspect-square animate-pulse rounded-xl bg-secondary/10"
                />
              ))}
            </div>
          ) : images.error ? (
            <div
              role="alert"
              className="flex flex-col items-start gap-2 rounded-lg border border-secondary/15 bg-surface p-3 text-sm"
            >
              <p>{images.error.message}</p>
              <Button
                type="button"
                secondary
                className="py-2"
                label={images.isFetching ? "Memuat..." : "Coba Lagi"}
                disabled={images.isFetching}
                onClick={() => images.refetch()}
              />
            </div>
          ) : files.length === 0 ? (
            <p className="py-6 text-center text-sm text-secondary/60">
              Belum ada foto di folder ini.
            </p>
          ) : (
            <>
              <div
                role="group"
                aria-label="Tampilan foto"
                className="flex flex-wrap gap-1.5"
              >
                {[
                  ["all", `Semua (${files.length})`],
                  ["selected", `Terpilih (${selected.length})`],
                ].map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={view === key}
                    onClick={() => setView(key)}
                    className={`cursor-pointer rounded-full px-3 py-1 text-xs transition-colors ${
                      view === key
                        ? "bg-accent text-primary"
                        : "bg-surface text-secondary/70 hover:text-secondary"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {visible.length === 0 ? (
                <p className="py-6 text-center text-sm text-secondary/60">
                  Belum ada foto yang dipilih.
                </p>
              ) : (
                <>
                  <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                    {page.map((file) => {
                      const on = ids.has(file.id);

                      return (
                        <li key={file.id}>
                          <button
                            type="button"
                            aria-pressed={on}
                            aria-label={`${on ? "Batalkan" : "Pilih"} ${file.name}`}
                            onClick={() => handleToggle(file)}
                            className={`relative block aspect-square w-full cursor-pointer overflow-hidden rounded-xl border-2 bg-surface outline-none transition-colors focus-visible:ring-1 focus-visible:ring-accent ${
                              on ? "border-accent" : "border-transparent"
                            }`}
                          >
                            <DriveThumb file={file} />
                            <span className="absolute inset-x-0 bottom-0 truncate bg-secondary/60 px-2 py-1 text-left text-xs text-primary">
                              {file.name}
                            </span>
                            {on && (
                              <span className="absolute right-2 top-2 flex size-6 items-center justify-center rounded-full bg-accent text-primary">
                                <IoCheckmark aria-hidden="true" />
                              </span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>

                  {shown < visible.length && (
                    <Button
                      type="button"
                      secondary
                      className="w-fit self-center py-2"
                      label={`Tampilkan lebih banyak (${visible.length - shown} lagi)`}
                      onClick={() => setShown((n) => n + PAGE_SIZE)}
                    />
                  )}
                </>
              )}

              {missing > 0 && (
                <p className="text-xs text-secondary/60">
                  {missing} foto di pilihan Anda tidak ada lagi di folder. Hapus
                  lewat daftar di bawah, lalu simpan.
                </p>
              )}
            </>
          )}

          {selected.length > 0 && (
            <details className="rounded-lg border border-secondary/15 bg-surface p-3 text-sm">
              <summary className="cursor-pointer font-medium">
                Daftar pilihan ({selected.length})
              </summary>
              <ul className="mt-2 flex max-h-48 flex-col gap-1 overflow-y-auto">
                {selected.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="min-w-0 break-all">{item.name}</span>
                    <button
                      type="button"
                      aria-label={`Hapus ${item.name} dari pilihan`}
                      onClick={() => handleRemove(item.id)}
                      className="shrink-0 cursor-pointer text-xs text-secondary/60 transition-colors hover:text-accent"
                    >
                      Hapus
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          )}

          <div className="sticky bottom-2 z-10 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-secondary/15 bg-primary p-3">
            <div className="flex flex-col">
              <p className="text-sm font-medium">
                {selected.length}/{limit} dipilih
              </p>
              <p className="text-xs text-secondary/60">
                {dirty
                  ? "Ada perubahan yang belum disimpan."
                  : gallery.selection
                    ? `Tersimpan ${deadlineText(gallery.selection.updated_at, timezone)}`
                    : "Belum ada pilihan tersimpan."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {waUrl && !dirty && (
                <Button
                  type="button"
                  secondary
                  className="py-2"
                  label="Kirim lewat WhatsApp"
                  onClick={openWhatsapp}
                />
              )}
              <Button
                type="button"
                className="py-2"
                label={
                  saveMutation.isPending ? "Menyimpan..." : "Simpan pilihan"
                }
                disabled={!dirty || saveMutation.isPending}
                onClick={handleSave}
              />
            </div>
          </div>
        </>
      )}

      {!isOpen && (
        <>
          {saved.length === 0 ? (
            <p className="text-sm text-secondary/60">
              Tidak ada pilihan yang tersimpan.
            </p>
          ) : (
            <>
              <p className="text-sm font-medium">
                Pilihan tersimpan ({saved.length})
              </p>
              <ol className="max-h-60 list-decimal overflow-y-auto pl-5 text-sm">
                {saved.map((item) => (
                  <li key={item.id} className="break-all">
                    {item.name}
                  </li>
                ))}
              </ol>
              {waUrl && (
                <Button
                  type="button"
                  secondary
                  className="w-fit py-2"
                  label="Kirim lewat WhatsApp"
                  onClick={openWhatsapp}
                />
              )}
            </>
          )}
        </>
      )}
    </section>
  );
}
