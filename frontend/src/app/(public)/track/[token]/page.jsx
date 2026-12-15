"use client";

import { useEffect } from "react";
import { useParams } from "next/navigation";
import { IoCheckmarkCircle, IoEllipseOutline, IoTime } from "react-icons/io5";
import Button from "../../../../components/button.jsx"; // sesuaikan path
import BookingStatusTag from "../../../../components/booking-status-tag.jsx";
import { LoadError } from "../../../../components/query-state.jsx";
import TrackGallery from "../../../../components/track/track-gallery.jsx";
import { normalizeApiError } from "../../../../lib/api/errors.js";
import {
  formatDate,
  formatTimeRange,
  whatsappUrl,
  zoneLabel,
} from "../../../../lib/format.js";
import { usePublicTracking } from "../../../../features/public/tracking/hooks.js";
import { stepInfo } from "../../../../features/public/tracking/utils.js";

/*
  Rute: app/track/[token]/page.jsx  (publik, di luar layout yang butuh login)
  Klien membuka halaman ini lewat link tracking dari fotografer.
*/
const STEP_ICON = {
  DONE: (
    <IoCheckmarkCircle aria-hidden="true" className="text-xl text-accent" />
  ),
  IN_PROGRESS: <IoTime aria-hidden="true" className="text-xl text-accent" />,
  PENDING: (
    <IoEllipseOutline
      aria-hidden="true"
      className="text-xl text-secondary/40"
    />
  ),
};

function Card({ title, children }) {
  return (
    <section className="flex flex-col gap-3 rounded-xl bg-primary p-4">
      {title && <h2 className="font-medium">{title}</h2>}
      {children}
    </section>
  );
}

export default function TrackPage() {
  const { token } = useParams();
  const { data, error, isLoading, isFetching, refetch } =
    usePublicTracking(token);

  // Halaman klien jangan diindeks mesin pencari (server juga mengirim header yang sama)
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);

  const businessName = data?.business?.name;
  useEffect(() => {
    if (!businessName) return undefined;

    const previous = document.title;
    document.title = `Progres booking - ${businessName}`;
    return () => {
      document.title = previous;
    };
  }, [businessName]);

  let body;

  if (isLoading) {
    body = (
      <div aria-busy="true" className="flex flex-col gap-3">
        <div className="h-24 animate-pulse rounded-xl bg-secondary/10" />
        <div className="h-40 animate-pulse rounded-xl bg-secondary/10" />
        <div className="h-64 animate-pulse rounded-xl bg-secondary/10" />
      </div>
    );
  } else if (!data) {
    // 404 TRACKING_NOT_FOUND: token salah / link dimatikan / akun nonaktif.
    // Diulang pun hasilnya sama, jadi tanpa tombol coba lagi.
    const apiError = error ? normalizeApiError(error) : null;
    const notFound =
      apiError?.code === "TRACKING_NOT_FOUND" || apiError?.status === 404;

    body = (
      <Card>
        <LoadError
          message={
            notFound
              ? "Link tidak ditemukan atau sudah dimatikan. Minta link yang baru ke studio."
              : (apiError?.message ?? "Halaman tidak bisa dimuat.")
          }
          onRetry={notFound ? undefined : refetch}
          retrying={isFetching}
        />
      </Card>
    );
  } else {
    const { business, booking, progress, steps, gallery } = data;
    const timezone = business.timezone ?? "Asia/Jakarta";
    const contactUrl = whatsappUrl(business.whatsapp);

    body = (
      <>
        <Card>
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              {business.logo_url && (
                // eslint-disable-next-line @next/next/no-img-element -- URL dari storage eksternal
                <img
                  referrerPolicy="no-referrer"
                  src={business.logo_url}
                  alt=""
                  className="size-14 shrink-0 rounded-xl object-cover"
                />
              )}
              <p className="min-w-0 break-words text-lg font-bold">
                {business.name ?? "Studio"}
              </p>
            </div>

            {contactUrl && (
              <Button
                type="button"
                secondary
                className="shrink-0 py-2"
                label="Hubungi studio"
                onClick={() =>
                  window.open(contactUrl, "_blank", "noopener,noreferrer")
                }
              />
            )}
          </div>
        </Card>

        <Card>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm text-secondary/60">Booking atas nama</p>
              <p className="break-words text-lg font-semibold">
                {booking.client_name}
              </p>
            </div>
            <BookingStatusTag status={booking.status} />
          </div>

          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            {[
              ["Jenis sesi", booking.session_type],
              ["Paket", booking.package_name],
              [
                "Tanggal",
                booking.start_at
                  ? formatDate(booking.start_at, timezone)
                  : null,
              ],
              [
                "Jam",
                booking.start_at
                  ? `${formatTimeRange(booking.start_at, booking.end_at, timezone)} ${zoneLabel(timezone)}`
                  : null,
              ],
              ["Lokasi", booking.location],
            ]
              .filter(([, value]) => value)
              .map(([label, value]) => (
                <div key={label} className="contents">
                  <dt className="text-secondary/60">{label}</dt>
                  <dd className="break-words">{value}</dd>
                </div>
              ))}
          </dl>
        </Card>

        {steps.length > 0 && (
          <Card title="Progres pengerjaan">
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-xs text-secondary/60">
                <span>
                  {progress.done} dari {progress.total} tahap selesai
                </span>
                <span>{progress.percent}%</span>
              </div>
              <div
                role="progressbar"
                aria-valuenow={progress.percent}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-2 overflow-hidden rounded-full bg-secondary/10"
              >
                <div
                  className="h-full rounded-full bg-accent transition-[width] duration-500"
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
            </div>

            <ol className="flex flex-col gap-3">
              {steps.map((step, index) => {
                const info = stepInfo(step, timezone);

                return (
                  <li
                    key={`${step.name}-${index}`}
                    className="flex items-start gap-3"
                  >
                    <span className="mt-0.5 shrink-0">
                      {STEP_ICON[step.status] ?? STEP_ICON.PENDING}
                    </span>
                    <div className="min-w-0">
                      <p className="font-medium">{step.name}</p>
                      <p className="text-sm text-secondary/60">
                        {info.label}
                        {info.detail ? `, ${info.detail}` : ""}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </Card>
        )}

        {gallery && (
          <TrackGallery
            token={token}
            gallery={gallery}
            timezone={timezone}
            clientName={booking.client_name}
            whatsapp={business.whatsapp}
          />
        )}
      </>
    );
  }

  return (
    <div className="min-h-dvh w-full bg-landing pt-24">
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-3 p-3 sm:p-6">
        {body}
      </main>
    </div>
  );
}
