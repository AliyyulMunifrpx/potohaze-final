"use client";

import { useState } from "react";
import Button from "../button.jsx";
import ConfirmModal from "../confirm-modal.jsx";
import UniversalTag from "../tag.jsx";
import { LoadError } from "../query-state.jsx";
import GalleryFormModal from "./gallery-form-modal.jsx";
import notify from "../../lib/notify.js";
import { normalizeApiError } from "../../lib/api/errors.js";
import { useBookingTracking } from "../../features/public/tracking/hooks.js";
import {
  useGallery,
  useSendGallery,
  useDeleteGallery,
} from "../../features/user/gallery/hooks.js";
import {
  galleryStatus,
  deadlineText,
  photographerSelectionText,
} from "../../features/user/gallery/utils.js";
import RawGroupingPanel from "./raw-grouping-panel.jsx";

function Info({ label, children }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className="text-xs text-secondary/60">{label}</span>
      <span className="break-words">{children || "-"}</span>
    </div>
  );
}

/*
  Bagian Gallery di modal detail booking (sisi fotografer): link folder Drive, kuota,
  durasi, kirim ke klien, dan pilihan foto klien. Gallery gratis (tanpa trial / PRO).

  Catatan: data boleh null (belum ada gallery). Itu BUKAN gagal muat, jadi tidak
  dibungkus QueryState.
*/
export default function BookingGallerySection({
  bookingId,
  clientName,
  timezone,
}) {
  const {
    data: gallery,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useGallery(bookingId);
  const tracking = useBookingTracking(bookingId);
  const sendMutation = useSendGallery();
  const deleteMutation = useDeleteGallery();

  const [formOpen, setFormOpen] = useState(false);
  const [confirmSend, setConfirmSend] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const status = gallery ? galleryStatus(gallery.status) : null;
  const isDraft = gallery?.status === "DRAFT";
  const selection = gallery?.selection ?? null;

  const doSend = async () => {
    try {
      const sent = await sendMutation.mutateAsync({ bookingId });
      notify.success(
        `Gallery dikirim. Klien bisa memilih sampai ${deadlineText(sent.select_until, timezone)}.`,
      );
    } catch (error) {
      const err = normalizeApiError(error);
      console.log(err);
      return notify.error(err.message);
    } finally {
      setConfirmSend(false);
    }
  };

  // Pertama kali langsung kirim. Mengirim ulang menghitung ulang waktu, jadi minta konfirmasi.
  const handleSendClick = () => (isDraft ? doSend() : setConfirmSend(true));

  const handleDelete = async () => {
    try {
      await deleteMutation.mutateAsync({ bookingId });
      notify.success("Gallery dihapus.");
    } catch (error) {
      notify.error(normalizeApiError(error).message);
    } finally {
      setConfirmDelete(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(
        photographerSelectionText({ clientName, items: selection.items }),
      );
      notify.success("Daftar foto disalin.");
    } catch {
      notify.error(
        "Daftar tidak bisa disalin. Salin manual dari daftar di atas.",
      );
    }
  };

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-medium">Gallery</h3>

        <div className="flex items-center gap-3">
          {status && (
            <UniversalTag {...status.tone}>{status.label}</UniversalTag>
          )}

          {gallery === null && (
            <Button
              type="button"
              className="py-2"
              label="+ Gallery"
              onClick={() => setFormOpen(true)}
            />
          )}
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2" aria-busy="true">
          <div className="h-10 animate-pulse rounded-xl bg-secondary/10" />
          <div className="h-10 animate-pulse rounded-xl bg-secondary/10" />
        </div>
      ) : gallery === undefined ? (
        <LoadError
          message={
            error
              ? normalizeApiError(error).message
              : "Gallery tidak bisa dimuat."
          }
          onRetry={refetch}
          retrying={isFetching}
        />
      ) : gallery === null ? (
        <p className="py-8 text-center text-secondary/70">
          Belum ada gallery. Buat gallery supaya klien bisa memilih foto lewat
          halaman tracking.
        </p>
      ) : (
        <div
          className={`flex flex-col gap-3 rounded-xl border border-secondary/15 bg-surface p-3 ${
            isFetching ? "opacity-60 transition-opacity" : ""
          }`}
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Info label="Folder Drive">
              <Button
                label={"Buka folder"}
                href={gallery.drive_url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2"
              >
                Buka folder
              </Button>
            </Info>
            <Info label="Kuota">
              {gallery.quota === null ? "Tanpa batas" : `${gallery.quota} foto`}
            </Info>
            <Info label="Durasi memilih">{gallery.duration_days} hari</Info>
            <Info label="Dibuka">
              {gallery.opens_at
                ? deadlineText(gallery.opens_at, timezone)
                : "Belum dikirim"}
            </Info>
            <Info label="Batas memilih">
              {gallery.select_until
                ? deadlineText(gallery.select_until, timezone)
                : null}
            </Info>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              label={isDraft ? "Kirim ke klien" : "Kirim ulang"}
              className="py-2"
              disabled={sendMutation.isPending}
              onClick={handleSendClick}
            />
            <Button
              type="button"
              secondary
              label="Ubah"
              className="py-2 bg-primary"
              onClick={() => setFormOpen(true)}
            />
            <Button
              type="button"
              secondary
              label="Hapus"
              className="py-2 bg-primary"
              disabled={deleteMutation.isPending}
              onClick={() => setConfirmDelete(true)}
            />
          </div>

          {tracking.data?.enabled === false ? (
            <p
              role="status"
              className="rounded-lg border border-accent/40 bg-accent/10 p-3 text-sm"
            >
              Link tracking booking ini sedang mati, jadi klien belum bisa
              membuka gallery. Nyalakan di bagian Link tracking.
            </p>
          ) : (
            <p className="text-xs text-secondary/60">
              {isDraft
                ? "Klien belum melihat apa-apa sampai gallery dikirim. "
                : ""}
              Klien membukanya lewat halaman tracking booking ini.
            </p>
          )}

          <div className="flex flex-col gap-2 border-t border-secondary/15 pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-medium">Pilihan klien</p>

              {selection?.items.length > 0 && (
                <Button
                  type="button"
                  secondary
                  label="Salin daftar"
                  className="py-2 bg-primary"
                  onClick={handleCopy}
                />
              )}
            </div>

            {!selection ? (
              <p className="text-sm text-secondary/60">
                Klien belum memilih foto.
              </p>
            ) : selection.items.length === 0 ? (
              <p className="text-sm text-secondary/60">
                Klien menyimpan pilihan kosong.
              </p>
            ) : (
              <>
                <p className="text-xs text-secondary/60">
                  {selection.count} foto, disimpan{" "}
                  {deadlineText(selection.updated_at, timezone)}
                </p>
                <ol className="max-h-48 list-decimal overflow-y-auto pl-5 text-sm">
                  {selection.items.map((item) => (
                    <li key={item.id} className="break-all">
                      {item.name}
                    </li>
                  ))}
                </ol>
                <RawGroupingPanel
                  key={bookingId}
                  items={selection.items}
                  clientName={clientName}
                />{" "}
              </>
            )}
          </div>
        </div>
      )}

      <GalleryFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        bookingId={bookingId}
        gallery={gallery ?? null}
      />

      <ConfirmModal
        open={confirmSend}
        onClose={() => setConfirmSend(false)}
        title="Kirim ulang gallery?"
        message="Hitungan waktu memilih dimulai ulang dari hari ini. Pilihan klien yang sudah tersimpan tidak dihapus. Kalau Anda hanya ingin menambah waktu, ubah durasinya lewat tombol Ubah."
        confirmLabel="Kirim ulang"
        busyLabel="Mengirim..."
        onConfirm={doSend}
      />

      <ConfirmModal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Hapus gallery?"
        message="Gallery beserta pilihan klien akan dihapus, dan klien langsung tidak melihat bagian gallery lagi. Untuk membuka lagi, buat ulang lalu kirim."
        confirmLabel="Hapus"
        busyLabel="Menghapus..."
        onConfirm={handleDelete}
      />
    </section>
  );
}
