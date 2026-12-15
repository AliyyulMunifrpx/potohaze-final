"use client";

// Taruh sebagai components/user/booking-requests/booking-form-settings-modal.jsx
// Pengaturan form booking publik milik fotografer (aktif/nonaktif, sapaan) + link untuk dibagikan.
// Slug TIDAK diatur di sini: satu slug akun dipakai untuk website dan form, diatur di halaman Bisnis.
//   <BookingFormSettingsModal open onClose />
// Tanpa <form>, jadi Enter di kolom isian tidak mengirim apa pun.

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "../../button.jsx";
import ResponsiveModal from "../../responsive-modal.jsx";
import UniversalTag from "../../tag.jsx";
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import {
  useBookingForm,
  useSaveBookingForm,
} from "../../../features/user/booking-form/hooks.js";

const UPGRADE_HREF = "/pricing"; // GANTI ke halaman upgrade / pilih plan di proyekmu
const PACKAGES_HREF = "/packages";
const BUSINESS_HREF = "/business"; // GANTI ke halaman Bisnis (tempat mengatur slug) di proyekmu
const INTRO_MAX = 500;

const NO_SLUG_MESSAGE =
  "Alamat publik belum diatur. Atur dulu di halaman Bisnis, lalu aktifkan form.";

function toSaveError(err) {
  const api = normalizeApiError(err);
  switch (api.code) {
    case "PUBLIC_SLUG_REQUIRED":
      return { message: NO_SLUG_MESSAGE, business: true };
    case "NO_PUBLIC_PACKAGE":
      return {
        message:
          "Belum ada paket publik. Aktifkan dan tampilkan minimal 1 paket di halaman Paket, lalu aktifkan form.",
        packages: true,
      };
    case "PRO_REQUIRED":
      return {
        message:
          "Form booking publik butuh akun trial atau PRO. Form yang sedang aktif hanya bisa dinonaktifkan sampai kamu upgrade.",
        upgrade: true,
      };
    default:
      return { message: api.message, detail: api.detail ?? "" };
  }
}

function StatusBadge({ form }) {
  if (!form) return null;
  if (form.is_live)
    return <UniversalTag success>Aktif, bisa dibuka klien</UniversalTag>;
  if (form.is_enabled && form.locked)
    return <UniversalTag danger>Mati: akun bukan PRO</UniversalTag>;
  if (form.is_enabled && !form.slug)
    return <UniversalTag danger>Mati: alamat publik belum diatur</UniversalTag>;
  if (form.is_enabled && form.public_package_count === 0)
    return <UniversalTag danger>Mati: belum ada paket publik</UniversalTag>;
  return <UniversalTag warning>Nonaktif</UniversalTag>;
}

function Body({ initial, onClose }) {
  const router = useRouter();
  const isNew = !initial;
  const [enabled, setEnabled] = useState(initial?.is_enabled ?? false);
  const [intro, setIntro] = useState(initial?.intro_text ?? "");
  const [error, setError] = useState(null);
  const { mutateAsync: save, isPending } = useSaveBookingForm();

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const slug = initial?.slug ?? null; // slug akun, hanya dibaca di sini
  // Form belum pernah dibuat = slug belum diketahui dari sini; biarkan server yang menjawab (PUBLIC_SLUG_REQUIRED).
  const noSlug = Boolean(initial) && !slug;
  const link = slug ? `${origin}/${slug}` : "";

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      notify.success("Link disalin");
    } catch {
      notify.error("Tidak bisa menyalin otomatis. Salin link-nya manual.");
    }
  };

  const handleSave = async () => {
    if (isPending) return;
    setError(null);

    if (enabled && noSlug) {
      setError({ message: NO_SLUG_MESSAGE, business: true });
      return;
    }
    if (intro.length > INTRO_MAX) {
      setError({
        field: "intro",
        message: `Sapaan maksimal ${INTRO_MAX} karakter.`,
      });
      return;
    }

    // Pertama kali: kirim semuanya. Setelahnya: hanya yang berubah. Jangan pernah kirim `slug` (ditolak 400).
    const payload = isNew
      ? { is_enabled: enabled, intro_text: intro }
      : {
          ...(enabled !== initial.is_enabled && { is_enabled: enabled }),
          ...(intro !== (initial.intro_text ?? "") && { intro_text: intro }),
        };

    if (Object.keys(payload).length === 0) {
      notify.error("Belum ada yang diubah");
      return;
    }

    try {
      await save(payload);
      notify.success("Pengaturan form disimpan");
      onClose();
    } catch (err) {
      const info = toSaveError(err);
      setError(info);
      notify.error(info.message);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {initial && (
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge form={initial} />
          <span className="text-sm text-secondary/60">
            {initial.public_package_count} paket publik
          </span>
        </div>
      )}

      {initial?.locked && (
        <div className="rounded-xl bg-accent/10 p-3 text-sm text-secondary">
          Akunmu belum PRO. Form yang sedang aktif hanya bisa dinonaktifkan
          sampai kamu upgrade.
        </div>
      )}

      {noSlug && (
        <div className="flex flex-col gap-2 rounded-xl bg-accent/10 p-3 text-sm text-secondary">
          <p>
            Alamat publik belum diatur. Form memakai alamat yang sama dengan
            website, diatur di halaman Bisnis.
          </p>
          <div className="max-w-[200px]">
            <Button
              type="button"
              secondary
              label="Atur di halaman Bisnis"
              onClick={() => router.push(BUSINESS_HREF)}
            />
          </div>
        </div>
      )}

      <label className="flex cursor-pointer items-center gap-2 text-secondary">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => setEnabled(e.target.checked)}
          disabled={isPending}
          className="h-4 w-4 cursor-pointer accent-accent"
        />
        Aktifkan form (klien bisa mengirim permintaan lewat link)
      </label>

      <div className="flex flex-col gap-1">
        <label htmlFor="booking-form-intro" className="text-secondary">
          Sapaan di atas form (opsional)
        </label>
        <textarea
          id="booking-form-intro"
          value={intro}
          maxLength={INTRO_MAX}
          disabled={isPending}
          placeholder="Halo! Isi form ini ya, nanti kami hubungi lewat WhatsApp."
          onChange={(e) => setIntro(e.target.value)}
          className="min-h-24 w-full rounded-xl border border-secondary/50 bg-transparent p-2 text-secondary outline-none focus:border-2 focus:border-secondary disabled:opacity-50"
        />
        <p className="text-sm text-secondary/60">
          {intro.length}/{INTRO_MAX}
        </p>
        {error?.field === "intro" && (
          <p className="text-sm text-destructive">{error.message}</p>
        )}
      </div>

      {link && (
        <div className="flex flex-col gap-2 rounded-2xl bg-primary p-3">
          <p className="text-sm text-secondary/60">
            Link untuk dibagikan ke klien
          </p>
          <p className="break-all text-secondary">{link}</p>
          <p className="text-sm text-secondary/60">
            Link ini sama dengan alamat website. Kalau website-mu sedang tayang,
            klien melihat website (paket dan form ada di sana). Kalau tidak,
            klien melihat halaman form saja. Ubah alamatnya di halaman Bisnis.
          </p>
          <div className="max-w-[160px]">
            <Button
              type="button"
              secondary
              label="Salin link"
              onClick={copyLink}
            />
          </div>
        </div>
      )}

      <p className="text-sm text-secondary/60">
        Paket yang tampil di form: paket aktif yang &quot;Tampil di
        publik&quot;. Atur lewat halaman Paket. Form mati sementara kalau tidak
        ada paket publik.
      </p>

      {error && !error.field && (
        <div className="flex flex-col gap-3 rounded-xl bg-destructive/10 p-3 text-destructive">
          <div>
            <p className="font-medium">{error.message}</p>
            {error.detail && <p className="mt-1 text-sm">{error.detail}</p>}
          </div>
          {error.upgrade && (
            <div className="max-w-[200px]">
              <Button
                type="button"
                label="Upgrade"
                onClick={() => router.push(UPGRADE_HREF)}
              />
            </div>
          )}
          {error.business && (
            <div className="max-w-[240px]">
              <Button
                type="button"
                label="Atur di halaman Bisnis"
                onClick={() => router.push(BUSINESS_HREF)}
              />
            </div>
          )}
          {error.packages && (
            <div className="max-w-[200px]">
              <Button
                type="button"
                label="Buka halaman Paket"
                onClick={() => router.push(PACKAGES_HREF)}
              />
            </div>
          )}
        </div>
      )}

      <div className="flex gap-2 pt-2">
        <Button
          type="button"
          label={isPending ? "Menyimpan..." : "Simpan"}
          disabled={isPending}
          onClick={handleSave}
        />
        <Button
          type="button"
          secondary
          label="Batal"
          disabled={isPending}
          onClick={onClose}
        />
      </div>
    </div>
  );
}

function Loader({ onClose }) {
  const { data, isLoading, isFetching, error, refetch } = useBookingForm(); // data: form, atau null kalau belum dibuat

  if (isLoading) {
    return (
      <div className="flex flex-col gap-3" aria-busy="true">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-12 animate-pulse rounded-xl bg-secondary/10"
          />
        ))}
      </div>
    );
  }
  if (error || data === undefined) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-secondary/80">
          {error
            ? normalizeApiError(error).message
            : "Pengaturan tidak bisa dimuat."}
        </p>
        <div className="w-full max-w-[180px]">
          <Button
            type="button"
            label="Coba Lagi"
            disabled={isFetching}
            onClick={() => refetch()}
          />
        </div>
      </div>
    );
  }
  // key: isian di-reset kalau data dari server berganti (mis. setelah disimpan)
  return (
    <Body key={data?.updated_at ?? "new"} initial={data} onClose={onClose} />
  );
}

export default function BookingFormSettingsModal({ open, onClose }) {
  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title="Pengaturan Form Booking"
    >
      {open && <Loader onClose={onClose} />}
    </ResponsiveModal>
  );
}
