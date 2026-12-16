"use client";

import { useState } from "react";
import Link from "next/link";
import Button from "../button.jsx";
import ConfirmModal from "../confirm-modal.jsx";
import QueryState from "../query-state.jsx";
import UniversalTag from "../tag.jsx";
import notify from "../../lib/notify.js";
import { normalizeApiError } from "../../lib/api/errors.js";
import { usesProQuota } from "../../lib/settings-utils.js";
import { useSubscription } from "../../features/user/subscription/hooks.js";
import {
  useBookingTracking,
  useSetBookingTracking,
  useRegenerateBookingTracking,
} from "../../features/public/tracking/hooks.js";
import { trackingUrl } from "../../features/public/tracking/utils.js";

/*
  Link tracking publik satu booking (/track/[token]). Mati secara default, dinyalakan
  fotografer per booking. Menyalakan dan mengganti link butuh trial / PRO aktif;
  membaca tidak. Gallery dan progres klien dibuka lewat link ini.
*/
export default function BookingTrackingSection({ bookingId }) {
  const { data, isLoading, isFetching, refetch } =
    useBookingTracking(bookingId);
  const { data: sub } = useSubscription();
  const setMutation = useSetBookingTracking();
  const regenerateMutation = useRegenerateBookingTracking();

  const [confirmRegenerate, setConfirmRegenerate] = useState(false);

  // Selama status langganan belum dimuat dianggap boleh, supaya tombol tidak berkedip
  const canWrite = !sub || usesProQuota(sub);
  const busy = setMutation.isPending || regenerateMutation.isPending;
  const origin = typeof window === "undefined" ? "" : window.location.origin;

  const handleToggle = async (enabled) => {
    try {
      const next = await setMutation.mutateAsync({
        bookingId,
        enabled: !enabled,
      });
      notify.success(
        next.enabled ? "Link tracking dinyalakan." : "Link tracking dimatikan.",
      );
    } catch (error) {
      notify.error(normalizeApiError(error).message);
    }
  };

  const handleRegenerate = async () => {
    try {
      await regenerateMutation.mutateAsync({ bookingId });
      notify.success(
        "Link baru dibuat. Link yang lama sudah tidak bisa dipakai.",
      );
    } catch (error) {
      notify.error(normalizeApiError(error).message);
    } finally {
      setConfirmRegenerate(false);
    }
  };

  const handleCopy = async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      notify.success("Link disalin.");
    } catch {
      notify.error("Link tidak bisa disalin. Salin manual dari kotak di atas.");
    }
  };

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-medium">Link tracking</h3>
        {data && (
          <UniversalTag {...(data.enabled ? { success: true } : {})}>
            {data.enabled ? "Menyala" : "Mati"}
          </UniversalTag>
        )}
      </div>

      <QueryState
        isLoading={isLoading}
        data={data}
        onRetry={refetch}
        retrying={isFetching}
        message="Status link tracking tidak bisa dimuat."
        skeleton={
          <div
            aria-busy="true"
            className="h-16 animate-pulse rounded-xl bg-secondary/10"
          />
        }
      >
        {(tracking) => {
          const url = tracking.token ? trackingUrl(origin, tracking.token) : "";

          return (
            <div
              className={`flex flex-col gap-3 rounded-xl border border-secondary/15 bg-surface p-3 ${
                isFetching ? "opacity-60 transition-opacity" : ""
              }`}
            >
              <p className="text-sm text-secondary/70">
                Klien melihat progres dan memilih foto lewat satu link tanpa
                login. Harga, pembayaran, dan catatan internal tidak ikut
                tampil.
              </p>

              {tracking.enabled && url && (
                <p className="break-all rounded-lg border border-secondary/15 bg-primary p-3 text-sm">
                  {url}
                </p>
              )}

              {!tracking.enabled && tracking.token && (
                <p className="text-xs text-secondary/60">
                  Link sedang dimatikan. Menyalakannya lagi memakai link yang
                  sama.
                </p>
              )}

              {!canWrite && (
                <p
                  role="status"
                  className="rounded-lg border border-accent/40 bg-accent/10 p-3 text-sm"
                >
                  Menyalakan atau mengganti link butuh trial atau PRO aktif.{" "}
                  <Link href="/subscriptions" className="text-accent underline">
                    Lihat langganan
                  </Link>
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  className={
                    tracking.enabled ? "bg-red-500 text-white py-2" : "py-2"
                  }
                  label={tracking.enabled ? "Matikan" : "Nyalakan"}
                  disabled={!canWrite || busy}
                  onClick={() => handleToggle(tracking.enabled)}
                />

                {tracking.enabled && url && (
                  <>
                    <Button
                      type="button"
                      secondary
                      className="bg-primary py-2"
                      label="Salin link"
                      onClick={() => handleCopy(url)}
                    />
                    <Button
                      href={url}
                      target="_blank"
                      label={"Buka"}
                      rel="noopener noreferrer"
                      className="py-2"
                    >
                      Buka
                    </Button>
                  </>
                )}

                {tracking.token && (
                  <Button
                    type="button"
                    secondary
                    className="bg-primary py-2"
                    label="Buat link baru"
                    disabled={!canWrite || busy}
                    onClick={() => setConfirmRegenerate(true)}
                  />
                )}
              </div>
            </div>
          );
        }}
      </QueryState>

      <ConfirmModal
        open={confirmRegenerate}
        onClose={() => setConfirmRegenerate(false)}
        title="Buat link baru?"
        message="Link yang lama langsung tidak bisa dipakai lagi dan klien yang memegangnya akan melihat halaman tidak ditemukan. Kirim link baru ke klien setelahnya."
        confirmLabel="Buat link baru"
        busyLabel="Membuat..."
        onConfirm={handleRegenerate}
      />
    </section>
  );
}
