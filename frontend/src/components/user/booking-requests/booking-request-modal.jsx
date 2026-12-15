"use client";

// Taruh sebagai components/user/booking-requests/booking-request-modal.jsx
// Detail permintaan booking + terima / tolak. Dibuka dari halaman kotak masuk:
//   <BookingRequestModal open={Boolean(selected)} request={selected} onClose={() => setSelected(null)} />
//
// Terima = membuat booking sungguhan (status INQUIRY) lewat aturan yang sama dengan BookingModal.
// Dari permintaan dipakai otomatis: paket, jumlah orang, jenis sesi, jadwal, lokasi, instansi, klien.
// Diisi di sini: fotografer, editor, deadline, jam selesai (kalau klien tidak mengisi), lalu yang opsional:
// DP, biaya tambahan, modal (kosong = server menyalin template modal), catatan, dan asal klien (klien baru).
// Tanpa <form>, jadi Enter di kolom isian tidak mengirim apa pun.
//
// SESUAIKAN import yang menunjuk file milik BookingModal (komponen field, hooks, validate.js) dengan
// lokasi aslinya di strukturmu. Semuanya dipakai persis seperti di BookingModal.

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Button from "../../button.jsx";
import Input from "../../input-field.jsx";
import ResponsiveModal from "../../responsive-modal.jsx";
import ConfirmModal from "../../confirm-modal.jsx";
import UniversalTag from "../../tag.jsx";
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import {
  formatDateTime,
  formatRupiah,
  formatRupiahInput,
  formatSchedule, // fungsi baru: tempel di lib/format.js (lihat catatan di pesan)
  parseRupiahInput,
} from "../../../lib/format.js";
import { zonedLocalToIso, zoneLabel } from "../../../lib/datetime.js";
import { toList } from "../../../lib/to-list.js";
import {
  validateAdditionalCosts,
  validateModalItems,
} from "../../../lib/validate.js";
import AdditionalCostsField from "../booking/additional-costs-field.jsx"; // milik BookingModal
import ModalItemsField from "../booking/modal-items-field.jsx"; // milik BookingModal
import { useMe } from "../../../features/auth/hooks.js";
import { useAdditionalCosts } from "../../../features/user/additional-cost/hooks.js";
import { useModalTemplate } from "../../../features/user/modal-template/hooks.js";
import { useSubscription } from "../../../features/user/subscription/hooks.js";
import { usePackages } from "../../../features/user/package/hooks.js";
import {
  useAcceptBookingRequest,
  useRejectBookingRequest,
} from "../../../features/user/booking-requests/hooks.js";
import { REQUEST_STATUS } from "./request-status.js";

const UPGRADE_HREF = "/pricing"; // GANTI ke halaman upgrade / pilih plan di proyekmu

// Permintaan sudah ditangani / hilang: tidak ada yang bisa diulang, cukup tutup dan muat ulang daftar.
const GONE_CODES = ["REQUEST_NOT_PENDING", "BOOKING_REQUEST_NOT_FOUND"];

// Validator milik BookingModal dipanggil apa adanya; hasil teks = pesan error. Gagal dijalankan -> dianggap lolos
// (server tetap memeriksa).
const checkWith = (fn, value) => {
  try {
    const result = fn(value);
    return typeof result === "string" && result ? result : null;
  } catch {
    return null;
  }
};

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

/** Error terima -> { message, detail, needPackage, upgrade, gone } */
function toAcceptError(err) {
  const api = normalizeApiError(err);
  const status = api.status ?? err?.response?.status;
  const base = {
    message: api.message,
    detail: api.detail ?? "",
    needPackage: false,
    upgrade: false,
    gone: false,
  };

  if (GONE_CODES.includes(api.code)) {
    return {
      ...base,
      gone: true,
      message:
        api.code === "REQUEST_NOT_PENDING"
          ? "Permintaan ini sudah diterima atau ditolak."
          : "Permintaan tidak ditemukan.",
    };
  }
  if (api.code === "PACKAGE_NOT_FOUND") {
    return {
      ...base,
      needPackage: true,
      message:
        "Paket pada permintaan ini sudah dihapus. Pilih paket pengganti di bawah.",
    };
  }
  if (api.code === "PACKAGE_INACTIVE") {
    return {
      ...base,
      needPackage: true,
      message:
        "Paket pada permintaan ini sedang nonaktif. Pilih paket lain, atau aktifkan dulu paketnya di halaman Paket.",
    };
  }
  if (api.code === "INVALID_DEADLINE") {
    return { ...base, message: "Deadline harus setelah jam selesai sesi." };
  }
  if (status === 403) return { ...base, upgrade: true }; // kuota booking plan habis (pesan dari server)
  return base;
}

function PackagePicker({ value, onChange, disabled }) {
  const { data } = usePackages();
  const options = toList(data).filter((p) => p.is_active);
  return (
    <div className="flex w-full flex-col gap-1">
      <label htmlFor="accept-package" className="text-secondary">
        Paket pengganti
      </label>
      <select
        id="accept-package"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-secondary/50 bg-transparent p-2 text-secondary outline-none focus:border-2 focus:border-secondary disabled:opacity-50"
      >
        <option value="">Pilih paket</option>
        {options.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name} - {formatRupiah(p.price)}
          </option>
        ))}
      </select>
    </div>
  );
}

function Body({ request, onClose, onAskReject }) {
  const router = useRouter();
  const { data: me } = useMe();
  const tz = me?.timezone ?? "Asia/Jakarta";
  const pending = request.status === "PENDING";
  const status = REQUEST_STATUS[request.status] ?? REQUEST_STATUS.PENDING;

  const [photographer, setPhotographer] = useState("");
  const [editor, setEditor] = useState("");
  const [deadline, setDeadline] = useState("");
  const [endAt, setEndAt] = useState("");
  const [packageId, setPackageId] = useState("");
  const [needPackage, setNeedPackage] = useState(false);
  const [dp, setDp] = useState("");
  const [additionalCosts, setAdditionalCosts] = useState([]);
  const [modalItems, setModalItems] = useState(""); // "" = belum disentuh -> tidak dikirim, server menyalin template
  const [note, setNote] = useState(request.note ?? "");
  // klien sudah mengisi "tahu dari mana" di form; dipakai otomatis, kolom ini hanya untuk mengoreksi
  const [clientSource, setClientSource] = useState(request.client_source ?? "");
  const [serverError, setServerError] = useState(null);

  const { data: costsData, isLoading: costsLoading } = useAdditionalCosts();
  const { data: templateData, isLoading: templateLoading } = useModalTemplate();
  const { data: subscription } = useSubscription();
  // limits.booking_modal_item: 0 = akun free tidak boleh menambah item modal custom (sama dengan BookingModal)
  const canAddCustomModal = subscription?.limits?.booking_modal_item !== 0;
  const costOptions = costsData ?? [];
  const modalTemplate = useMemo(
    () => [...(templateData ?? [])].sort((a, b) => a.order - b.order),
    [templateData],
  );

  const { mutateAsync: accept, isPending } = useAcceptBookingRequest();
  const needsEnd = !request.end_at;
  const wa = waLink(request.whatsapp);

  const problems = useMemo(() => {
    const list = [];
    if (!photographer.trim()) list.push("Nama fotografer wajib diisi.");
    if (!editor.trim()) list.push("Nama editor wajib diisi.");
    const endIso =
      request.end_at ?? (endAt ? zonedLocalToIso(endAt, tz) : null);
    if (needsEnd && !endAt)
      list.push("Jam selesai wajib diisi (klien tidak mengisinya).");
    if (!deadline) list.push("Deadline wajib diisi.");
    else if (
      endIso &&
      Date.parse(zonedLocalToIso(deadline, tz)) <= Date.parse(endIso)
    ) {
      list.push("Deadline harus setelah jam selesai sesi.");
    }
    if (needPackage && !packageId) list.push("Pilih paket pengganti.");
    const costError = checkWith(validateAdditionalCosts, additionalCosts);
    if (costError) list.push(costError);
    const modalError = checkWith(validateModalItems, modalItems);
    if (modalError) list.push(modalError);
    return list;
  }, [
    photographer,
    editor,
    deadline,
    endAt,
    needsEnd,
    needPackage,
    packageId,
    additionalCosts,
    modalItems,
    request.end_at,
    tz,
  ]);

  const handleAccept = async () => {
    if (isPending) return;
    if (problems.length > 0) {
      notify.error(problems[0]);
      return;
    }
    setServerError(null);

    // Sama dengan BookingModal: kosong -> tidak dikirim.
    const costs =
      additionalCosts.length > 0
        ? additionalCosts.map((row) => ({
            additional_cost_id: row.additional_cost_id,
            price: parseRupiahInput(row.price),
            ...(String(row.note ?? "").trim() && {
              note: String(row.note).trim(),
            }),
          }))
        : undefined;
    const modal = Array.isArray(modalItems)
      ? modalItems.map((row) => ({
          name: String(row.name ?? "").trim(),
          amount: parseRupiahInput(row.amount),
        }))
      : undefined;
    const dpAmount = parseRupiahInput(dp);
    const cleanNote = note.trim();

    const body = {
      photographer_name: photographer.trim(),
      editor_name: editor.trim(),
      deadline: zonedLocalToIso(deadline, tz),
      ...(needsEnd && endAt && { end_at: zonedLocalToIso(endAt, tz) }),
      ...(needPackage && packageId && { package_id: packageId }),
      ...(dpAmount !== null && { dp_amount: dpAmount }),
      ...(costs && { additional_costs: costs }),
      ...(modal && { modal_items: modal }),
      // catatan klien dipakai otomatis; hanya dikirim kalau fotografer mengubahnya
      ...(cleanNote &&
        cleanNote !== (request.note ?? "").trim() && { note: cleanNote }),
      ...(clientSource.trim() &&
        clientSource.trim() !== (request.client_source ?? "").trim() && {
          client_source: clientSource.trim(),
        }),
    };

    try {
      await accept({ id: request.id, body });
      notify.success("Permintaan diterima dan dibuat jadi booking");
      onClose();
    } catch (err) {
      const info = toAcceptError(err);
      if (info.gone) {
        notify.error(info.message);
        onClose();
        return;
      }
      if (info.needPackage) setNeedPackage(true);
      setServerError(info);
      notify.error(info.message);
    }
  };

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

      {pending && (
        <section className="flex flex-col gap-3 rounded-2xl bg-primary p-3">
          <div>
            <p className="text-lg font-semibold text-secondary">
              Terima jadi booking
            </p>
            <p className="text-sm text-secondary/60">
              Lengkapi data booking. Dibuat berstatus INQUIRY dan menghitung
              kuota booking.
            </p>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <Input
              name="accept-photographer"
              label="Nama fotografer"
              value={photographer}
              onChange={(e) => setPhotographer(e.target.value)}
              disabled={isPending}
            />
            <Input
              name="accept-editor"
              label="Nama editor"
              value={editor}
              onChange={(e) => setEditor(e.target.value)}
              disabled={isPending}
            />
            {needsEnd && (
              <Input
                type="datetime-local"
                name="accept-end-at"
                label="Jam selesai sesi"
                value={endAt}
                onChange={(e) => setEndAt(e.target.value)}
                disabled={isPending}
              />
            )}
            <Input
              type="datetime-local"
              name="accept-deadline"
              label="Deadline hasil"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              disabled={isPending}
            />
            <Input
              type="text"
              inputMode="numeric"
              name="accept-dp"
              label="DP yang diminta (opsional)"
              placeholder="Rp 200.000"
              value={dp}
              onChange={(e) => setDp(formatRupiahInput(e.target.value))}
              disabled={isPending}
            />
            <Input
              name="accept-client-source"
              label="Asal klien"
              placeholder="Form booking"
              maxLength={100}
              value={clientSource}
              onChange={(e) => setClientSource(e.target.value)}
              disabled={isPending}
            />
          </div>
          <p className="text-sm text-secondary/60">
            Jam mengikuti zona waktu akunmu ({zoneLabel(tz)}). DP tidak boleh
            lebih dari total. Asal klien hanya dipakai kalau nomor WhatsApp-nya
            belum terdaftar sebagai klien; isinya dari jawaban klien di form,
            boleh kamu koreksi. Klien yang sudah terdaftar dipakai apa adanya
            dan datanya tidak ditimpa.
          </p>

          <div className="flex flex-col gap-1">
            <p className="text-secondary">Biaya tambahan (opsional)</p>
            <AdditionalCostsField
              value={additionalCosts}
              onChange={setAdditionalCosts}
              options={costOptions}
              loading={costsLoading}
            />
            <p className="text-sm text-secondary/60">
              Harga diisi per booking.
            </p>
          </div>

          <div className="flex flex-col gap-1">
            <p className="text-secondary">Modal</p>
            <ModalItemsField
              value={modalItems}
              onChange={setModalItems}
              template={modalTemplate}
              loading={templateLoading}
              canAddCustom={canAddCustomModal}
            />
            <p className="text-sm text-secondary/60">
              {canAddCustomModal
                ? "Otomatis dari template modal. Ubah nominal atau hapus item kalau perlu."
                : "Dari template modal. Akun free hanya bisa mengubah nominal atau menghapus item."}
            </p>
          </div>

          <div className="flex flex-col gap-1">
            <label htmlFor="accept-note" className="text-secondary">
              Catatan
            </label>
            <textarea
              id="accept-note"
              value={note}
              maxLength={5000}
              disabled={isPending}
              onChange={(e) => setNote(e.target.value)}
              className="min-h-20 w-full rounded-xl border border-secondary/50 bg-transparent p-2 text-secondary outline-none focus:border-2 focus:border-secondary disabled:opacity-50"
            />
            <p className="text-sm text-secondary/60">
              Terisi dari catatan klien. Ubah kalau perlu.
            </p>
          </div>
          {needPackage && (
            <PackagePicker
              value={packageId}
              onChange={setPackageId}
              disabled={isPending}
            />
          )}
        </section>
      )}

      {pending &&
        problems.length > 0 &&
        (photographer || editor || deadline || endAt) && (
          <ul className="list-disc rounded-xl bg-accent/10 p-3 pl-8 text-sm text-secondary">
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        )}

      {serverError && (
        <div className="flex flex-col gap-3 rounded-xl bg-destructive/10 p-3 text-destructive">
          <div>
            <p className="font-medium">{serverError.message}</p>
            {serverError.detail && (
              <p className="mt-1 text-sm">{serverError.detail}</p>
            )}
          </div>
          {serverError.upgrade && (
            <div className="max-w-[200px]">
              <Button
                type="button"
                label="Upgrade"
                onClick={() => router.push(UPGRADE_HREF)}
              />
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-2 pt-2">
        {pending && (
          <>
            <Button
              type="button"
              label={isPending ? "Memproses..." : "Terima"}
              disabled={isPending}
              onClick={handleAccept}
            />
            <Button
              type="button"
              secondary
              label="Tolak"
              className="bg-secondary/5 text-destructive"
              disabled={isPending}
              onClick={onAskReject}
            />
          </>
        )}
        <Button
          type="button"
          secondary
          label="Tutup"
          disabled={isPending}
          onClick={onClose}
        />
      </div>
    </div>
  );
}

export default function BookingRequestModal({ open, onClose, request }) {
  const [rejecting, setRejecting] = useState(false);
  const { mutateAsync: reject } = useRejectBookingRequest();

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
      <ResponsiveModal open={open} onClose={onClose} title="Permintaan Booking">
        {/* dirender hanya saat terbuka dan di-key per permintaan: isian selalu mulai dari kosong */}
        {open && request && (
          <Body
            key={request.id}
            request={request}
            onClose={onClose}
            onAskReject={() => setRejecting(true)}
          />
        )}
      </ResponsiveModal>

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
