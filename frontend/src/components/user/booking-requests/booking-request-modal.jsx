"use client";

// components/user/booking-requests/booking-request-modal.jsx
// Detail permintaan + tolak. "Terima" membuka BookingModal (form yang sama dengan Booking Baru).
// Pemakaian di halaman tidak berubah:
//   <BookingRequestModal open={Boolean(selected)} request={selected} onClose={() => setSelected(null)} />

import { useState } from "react";
import Button from "../../button.jsx";
import ResponsiveModal from "../../responsive-modal.jsx";
import ConfirmModal from "../../confirm-modal.jsx";
import UniversalTag from "../../tag.jsx";
import BookingModal from "../booking-modal.jsx";
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import {
  formatDateTime,
  formatRupiah,
  formatSchedule,
} from "../../../lib/format.js";
import { useMe } from "../../../features/auth/hooks.js";
import { useRejectBookingRequest } from "../../../features/user/booking-requests/hooks.js";
import { REQUEST_STATUS } from "./request-status.js";

const GONE_CODES = ["REQUEST_NOT_PENDING", "BOOKING_REQUEST_NOT_FOUND"];

const waLink = (phone) => {
  const digits = String(phone ?? "").replace(/\D/g, "");
  if (!digits) return "";
  return `https://wa.me/${digits.startsWith("0") ? `62${digits.slice(1)}` : digits}`;
};

function Row({ label, children }) {
  if (children === null || children === undefined || children === "")
    return null;
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
      <dt className="w-40 shrink-0 text-sm text-secondary/60">{label}</dt>
      <dd className="min-w-0 break-words text-secondary">{children}</dd>
    </div>
  );
}

function Body({ request, tz, onClose, onAskAccept, onAskReject }) {
  const pending = request.status === "PENDING";
  const status = REQUEST_STATUS[request.status] ?? REQUEST_STATUS.PENDING;
  const wa = waLink(request.whatsapp);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <UniversalTag {...{ [status.tone]: true }}>{status.label}</UniversalTag>
        <span className="text-sm text-secondary/60">
          Dikirim {formatDateTime(request.created_at, tz)}
        </span>
      </div>

      <dl className="flex flex-col gap-2 rounded-2xl bg-primary p-3">
        <Row label="Nama">{request.name}</Row>
        <Row label="WhatsApp">
          {wa ? (
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              {request.whatsapp}
            </a>
          ) : (
            request.whatsapp
          )}
        </Row>
        <Row label="Instagram">
          {request.instagram
            ? `@${String(request.instagram).replace(/^@/, "")}`
            : ""}
        </Row>
        <Row label="Paket">
          {request.package_name} ({formatRupiah(request.package_price)})
        </Row>
        <Row label="Jenis sesi">{request.session_type}</Row>
        <Row label="Jumlah orang">{request.number_of_people}</Row>
        <Row label="Kampus / instansi">{request.university_or_agency}</Row>
        <Row label="Jadwal">
          {formatSchedule(request.start_at, request.end_at, tz)}
        </Row>
        <Row label="Lokasi">{request.location}</Row>
        <Row label="Tahu dari mana">{request.client_source}</Row>
        <Row label="Catatan">{request.note}</Row>
        {request.status === "REJECTED" && (
          <Row label="Ditolak pada">
            {formatDateTime(request.handled_at, tz)}
          </Row>
        )}
        {request.status === "ACCEPTED" && (
          <Row label="Diterima pada">
            {formatDateTime(request.handled_at, tz)}
          </Row>
        )}
      </dl>

      {request.status === "ACCEPTED" && (
        <p className="text-sm text-secondary/70">
          Permintaan ini sudah menjadi booking. Cari di halaman Booking.
        </p>
      )}

      <div className="flex flex-wrap gap-2 pt-2">
        {pending && (
          <>
            <Button type="button" label="Terima" onClick={onAskAccept} />
            <Button
              type="button"
              secondary
              label="Tolak"
              className="bg-secondary/5 text-destructive"
              onClick={onAskReject}
            />
          </>
        )}
        <Button type="button" secondary label="Tutup" onClick={onClose} />
      </div>
    </div>
  );
}

export default function BookingRequestModal({ open, onClose, request }) {
  const { data: me } = useMe();
  const tz = me?.timezone ?? "Asia/Jakarta";
  const [accepting, setAccepting] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const { mutateAsync: reject } = useRejectBookingRequest();

  const closeAll = () => {
    setAccepting(false);
    onClose();
  };

  const confirmReject = async () => {
    if (!request) return;
    try {
      await reject(request.id);
      notify.success("Permintaan ditolak");
      setRejecting(false);
      onClose();
    } catch (err) {
      const api = normalizeApiError(err);
      notify.error(
        api.code === "REQUEST_NOT_PENDING"
          ? "Permintaan ini sudah ditangani sebelumnya."
          : api.message,
      );
      setRejecting(false);
      if (GONE_CODES.includes(api.code)) onClose();
    }
  };

  return (
    <>
      {/* detail disembunyikan saat form terima terbuka, supaya tidak ada dua modal bertumpuk */}
      <ResponsiveModal
        open={open && !accepting}
        onClose={onClose}
        title="Permintaan Booking"
      >
        {open && request && (
          <Body
            key={request.id}
            request={request}
            tz={tz}
            onClose={onClose}
            onAskAccept={() => setAccepting(true)}
            onAskReject={() => setRejecting(true)}
          />
        )}
      </ResponsiveModal>

      {/* Batal -> kembali ke detail; sukses -> tutup semuanya */}
      {request && (
        <BookingModal
          open={open && accepting}
          onClose={() => setAccepting(false)}
          onSuccess={closeAll}
          user={me}
          request={request}
        />
      )}

      <ConfirmModal
        open={rejecting}
        onClose={() => setRejecting(false)}
        title="Tolak permintaan?"
        message={`Permintaan dari ${request?.name ?? "klien ini"} ditolak dan tidak jadi booking. Klien tidak diberi tahu otomatis, jadi hubungi sendiri lewat WhatsApp kalau perlu.`}
        confirmLabel="Tolak"
        onConfirm={confirmReject}
      />
    </>
  );
}
