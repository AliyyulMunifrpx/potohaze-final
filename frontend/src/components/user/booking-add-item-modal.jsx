"use client";

// components/user/booking-add-item-modal.jsx
// Satu modal "Tambah" untuk empat jenis. Tiga jenis pertama bentuknya sama: tab sumber + tab Custom.
//
//   <BookingAddItemModal kind="cost" open onClose bookingId existing={idMasterTerpasang} />
//     tab "Dari daftar"   : pilih jenis biaya dari master (satu jenis sekali per booking)
//     tab "Custom"        : nama + harga + catatan
//
//   <BookingAddItemModal kind="modal" open onClose bookingId existing={namaItemModalBooking} />
//     tab "Dari template" : tambahkan item template yang belum ada (pencocokan lewat nama)
//     tab "Custom"        : nama + nominal
//
//   <BookingAddItemModal kind="checklist" open onClose bookingId existing={judulItemCeklisBooking} />
//     tab "Dari template" : tarik item template yang belum ada (pencocokan lewat judul)
//     tab "Custom"        : judul
//
//   <BookingAddItemModal kind="workflow" open onClose bookingId timezone={timezone} />
//     tidak ada tab sumber (tahap dari template sudah ikut saat booking dibuat), langsung form
//     tahap custom: nama + deadline (opsional). Selalu masuk di urutan paling akhir.
//
// existing: kind "cost" -> array id master (additional_cost_id) yang sudah terpasang,
//           kind "modal" -> array nama item modal, kind "checklist" -> array judul item ceklis.
// timezone: dipakai kind "workflow" untuk mengubah deadline (datetime-local) ke UTC.

import { useEffect, useState } from "react";
import Form from "../form.jsx";
import Button from "../button.jsx";
import ResponsiveModal from "../responsive-modal.jsx";
import notify from "../../lib/notify.js";
import { normalizeApiError } from "../../lib/api/errors.js";
import {
  formatRupiah,
  formatRupiahInput,
  parseRupiahInput,
  zonedInputToUtcIso,
  zoneLabel,
} from "../../lib/format.js";
import {
  trim,
  maxLen,
  validateCostPrice,
  validateModalAmount,
} from "../../lib/validate.js";
import { useAddBookingCost } from "../../features/user/booking/additional-costs/hooks.js";
import {
  useAddBookingModalItem,
  useApplyModalTemplate,
} from "../../features/user/booking/modal/hooks.js";
import {
  useAddBookingChecklistItem,
  useApplyChecklistTemplate,
} from "../../features/user/booking/checklist/hooks.js";
import { useAddWorkflowStep } from "../../features/user/booking/workflow/hooks.js";
import { useAdditionalCosts } from "../../features/user/additional-cost/hooks.js";
import { useModalTemplate } from "../../features/user/modal-template/hooks.js"; // sesuaikan nama hook
import { useChecklistTemplate } from "../../features/user/checklist/hooks.js"; // sesuaikan path & nama hook

/* ------------------------------ Konfigurasi ------------------------------ */

const KINDS = {
  cost: {
    title: "Tambah Biaya Tambahan",
    sourceTab: "Dari daftar",
    nameLabel: "Nama Biaya",
    namePlaceholder: "Contoh: Cetak foto 10R",
    nameMax: 100,
    withAmount: true,
    amountLabel: "Harga",
    amountValidate: validateCostPrice,
    amountHint: "Harga hanya berlaku untuk booking ini.",
    withNote: true,
    withDeadline: false,
    customHint:
      "Biaya khusus booking ini, tidak masuk ke halaman Biaya Tambahan. Khusus akun trial / PRO.",
    customSubmit: "Tambah biaya",
    customSuccess: "Biaya tambahan ditambahkan",
  },
  modal: {
    title: "Tambah Modal",
    sourceTab: "Dari template",
    nameLabel: "Nama Modal",
    namePlaceholder: "Contoh: Uang bensin",
    nameMax: 150,
    withAmount: true,
    amountLabel: "Nominal",
    amountValidate: validateModalAmount,
    amountHint: "Nominal hanya berlaku untuk booking ini.",
    withNote: false,
    withDeadline: false,
    customHint:
      "Item modal khusus booking ini, tidak mengubah template. Khusus akun trial / PRO.",
    customSubmit: "Tambah modal",
    customSuccess: "Modal ditambahkan",
    template: {
      useTemplate: useModalTemplate,
      useApply: useApplyModalTemplate,
      nameKey: "name",
      showAmount: true,
      unit: "item modal",
      emptyHint:
        "Belum ada template modal. Buat dulu di halaman Modal, atau pakai tab Custom.",
    },
  },
  checklist: {
    title: "Tambah Ceklis",
    sourceTab: "Dari template",
    nameLabel: "Judul Ceklis",
    namePlaceholder: "Contoh: Bawa baterai cadangan",
    nameMax: 150,
    withAmount: false,
    withNote: false,
    withDeadline: false,
    customHint:
      "Item ceklis khusus booking ini, tidak mengubah template. Khusus akun trial / PRO.",
    customSubmit: "Tambah ceklis",
    customSuccess: "Item ceklis ditambahkan",
    template: {
      useTemplate: useChecklistTemplate,
      useApply: useApplyChecklistTemplate,
      nameKey: "title",
      showAmount: false,
      unit: "item ceklis",
      emptyHint:
        "Belum ada template ceklis. Buat dulu di halaman Ceklis, atau pakai tab Custom.",
    },
  },
  workflow: {
    title: "Tambah Tahap",
    // tanpa sourceTab: langsung form custom
    nameLabel: "Nama Tahap",
    namePlaceholder: "Contoh: Cetak album",
    nameMax: 100,
    withAmount: false,
    withNote: false,
    withDeadline: true,
    customHint:
      "Tahap khusus booking ini, selalu di urutan paling akhir. Khusus akun trial / PRO.",
    customSubmit: "Tambah tahap",
    customSuccess: "Tahap ditambahkan",
  },
};

const TAB_BASE =
  "flex-1 rounded-full px-4 py-2 text-sm transition-colors enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-40";
const TAB_ACTIVE = "bg-secondary text-primary";
const TAB_IDLE = "bg-surface text-secondary enabled:hover:bg-secondary/10";

/* ------------------------------ Tab Custom (semua jenis) ------------------------------ */

function CustomForm({ kind, bookingId, timezone, onClose, onDone }) {
  const cfg = KINDS[kind];
  const { mutateAsync: addCost } = useAddBookingCost();
  const { mutateAsync: addModalItem } = useAddBookingModalItem();
  const { mutateAsync: addChecklistItem } = useAddBookingChecklistItem();
  const { mutateAsync: addStep } = useAddWorkflowStep();

  const handleSubmit = async (v) => {
    const name = trim(v.name);

    let amount = null;
    if (cfg.withAmount) {
      amount = parseRupiahInput(v.amount);
      if (amount === null) {
        notify.error(`${cfg.amountLabel} tidak valid`);
        return;
      }
    }

    // Deadline opsional: kosong -> tidak dikirim
    let deadline = null;
    if (cfg.withDeadline && v.deadline) {
      deadline = zonedInputToUtcIso(v.deadline, timezone);
      if (!deadline) {
        notify.error("Tanggal dan jam tidak valid");
        return;
      }
    }

    const note = cfg.withNote ? trim(v.note) : "";

    try {
      if (kind === "cost") {
        await addCost({
          bookingId,
          body: { name, price: amount, ...(note && { note }) },
        });
      } else if (kind === "modal") {
        await addModalItem({ bookingId, body: { name, amount } });
      } else if (kind === "checklist") {
        await addChecklistItem({ bookingId, body: { title: name } });
      } else {
        await addStep({
          bookingId,
          body: { name, ...(deadline && { deadline }) },
        });
      }

      notify.success(cfg.customSuccess);
      onDone();
    } catch (err) {
      const apiError = normalizeApiError(err);
      notify.error(apiError.message);
    }
  };

  const fields = [
    {
      name: "name",
      label: cfg.nameLabel,
      placeholder: cfg.namePlaceholder,
      required: true,
      validate: maxLen(cfg.nameMax),
      hint: cfg.customHint,
    },
    ...(cfg.withAmount
      ? [
          {
            name: "amount",
            label: cfg.amountLabel,
            type: "text",
            inputMode: "numeric",
            placeholder: "Rp 50.000",
            required: true,
            format: formatRupiahInput,
            validate: cfg.amountValidate,
            hint: cfg.amountHint,
          },
        ]
      : []),
    ...(cfg.withDeadline
      ? [
          {
            name: "deadline",
            label: "Deadline",
            type: "datetime-local",
            hint: `Opsional. Zona waktu ${zoneLabel(timezone)}`,
          },
        ]
      : []),
    ...(cfg.withNote
      ? [
          {
            name: "note",
            label: "Catatan",
            type: "textarea",
            placeholder: "Opsional, contoh: 10 lembar 4R",
            validate: maxLen(1000),
          },
        ]
      : []),
  ];

  return (
    <Form
      columns={1}
      submitLabel={cfg.customSubmit}
      cancelLabel="Batal"
      onCancel={onClose}
      onSubmit={handleSubmit}
      fields={fields}
    />
  );
}

/* ------------------------------ Tab sumber: master biaya tambahan ------------------------------ */

function CostSourceForm({ bookingId, existing, onClose, onDone }) {
  const { mutateAsync: addCost } = useAddBookingCost();
  const { data: costsData, isLoading, error } = useAdditionalCosts();

  useEffect(() => {
    if (!error) return;
    const apiError = normalizeApiError(error);
    notify.error(apiError.message);
  }, [error]);

  const used = new Set(existing);
  const options = (costsData ?? [])
    .filter((c) => !used.has(c.id))
    .map((c) => ({ value: c.id, label: c.name }));

  const handleSubmit = async (v) => {
    const price = parseRupiahInput(v.price);
    if (price === null) {
      notify.error("Harga tidak valid");
      return;
    }

    const note = trim(v.note);
    const body = {
      additional_cost_id: v.additional_cost_id,
      price,
      ...(note && { note }),
    };

    try {
      await addCost({ bookingId, body });
      notify.success("Biaya tambahan ditambahkan");
      onDone();
    } catch (err) {
      const apiError = normalizeApiError(err);
      notify.error(apiError.message);
    }
  };

  const fields = [
    {
      name: "additional_cost_id",
      label: "Jenis Biaya",
      type: "select",
      required: true,
      placeholder: isLoading
        ? "Memuat..."
        : options.length
          ? "Pilih biaya"
          : "Semua jenis biaya sudah ditambahkan",
      options,
      hint: options.length
        ? "Jenis biaya dikelola di halaman Biaya Tambahan."
        : "Pakai tab Custom untuk biaya khusus booking ini.",
    },
    {
      name: "price",
      label: "Harga",
      type: "text",
      inputMode: "numeric",
      placeholder: "Rp 50.000",
      required: true,
      format: formatRupiahInput,
      validate: validateCostPrice,
      hint: "Harga hanya berlaku untuk booking ini.",
    },
    {
      name: "note",
      label: "Catatan",
      type: "textarea",
      placeholder: "Opsional, contoh: 10 lembar 4R",
      validate: maxLen(1000),
    },
  ];

  return (
    <Form
      columns={1}
      submitLabel="Tambah biaya"
      cancelLabel="Batal"
      onCancel={onClose}
      onSubmit={handleSubmit}
      fields={fields}
    />
  );
}

/* ------------------------------ Tab sumber: template (modal & ceklis) ------------------------------ */

function TemplatePanel({ kind, bookingId, existing, onClose, onDone }) {
  const tpl = KINDS[kind].template;
  const { data, isLoading, error } = tpl.useTemplate();
  const { mutateAsync: applyTemplate, isPending } = tpl.useApply();

  useEffect(() => {
    if (!error) return;
    const apiError = normalizeApiError(error);
    notify.error(apiError.message);
  }, [error]);

  // Server mencocokkan lewat nama / judul (tanpa beda huruf besar / kecil, spasi pinggir diabaikan)
  const norm = (s) =>
    String(s ?? "")
      .trim()
      .toLowerCase();
  const have = new Set(existing.map(norm));
  const template = [...(data ?? [])].sort((a, b) => a.order - b.order);
  const missing = template.filter((item) => !have.has(norm(item[tpl.nameKey])));

  const handleApply = async () => {
    if (isPending) return;

    try {
      const result = await applyTemplate({ bookingId });
      const added = result?.added ?? 0;

      notify.success(
        added === 0
          ? "Semua item template sudah ada di booking ini"
          : `${added} ${tpl.unit} ditambahkan`,
      );
      onDone();
    } catch (err) {
      const apiError = normalizeApiError(err);
      notify.error(apiError.message);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {isLoading ? (
        <p className="text-secondary/70">Memuat template...</p>
      ) : template.length === 0 ? (
        <p className="text-secondary/70">{tpl.emptyHint}</p>
      ) : missing.length === 0 ? (
        <p className="text-secondary/70">
          Semua item template sudah ada di booking ini.
        </p>
      ) : (
        <>
          <p className="text-secondary/80">
            {missing.length} item template akan ditambahkan
            {tpl.showAmount ? " dengan nominal bawaan" : ""}. Item yang sudah
            ada tidak diubah.
          </p>
          <ul className="flex flex-col divide-y divide-secondary/10 rounded-xl border border-secondary/15 px-3">
            {missing.map((item) => (
              <li
                key={item.id ?? item[tpl.nameKey]}
                className="flex items-center justify-between gap-3 py-2 text-sm"
              >
                <span className="min-w-0 break-words">{item[tpl.nameKey]}</span>
                {tpl.showAmount && (
                  <span className="shrink-0 text-secondary/70">
                    {formatRupiah(item.amount)}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="flex gap-2 pt-3">
        <Button
          type="button"
          label={
            isPending
              ? "Memproses..."
              : missing.length > 0
                ? `Tambahkan ${missing.length} item`
                : "Tambahkan"
          }
          disabled={isPending || isLoading || missing.length === 0}
          onClick={handleApply}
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

/* ------------------------------ Komponen ------------------------------ */

export default function BookingAddItemModal({
  kind = "cost",
  open,
  onClose,
  bookingId,
  existing = [],
  timezone = "Asia/Jakarta",
  onSuccess,
}) {
  const cfg = KINDS[kind];
  const hasSource = Boolean(cfg.sourceTab);
  const [tab, setTab] = useState("source"); // "source" | "custom"

  useEffect(() => {
    if (!open) setTab("source");
  }, [open]);

  const done = onSuccess ?? onClose;
  const isCustom = !hasSource || tab === "custom";

  return (
    <ResponsiveModal open={open} onClose={onClose} title={cfg.title}>
      <div className="flex flex-col gap-4">
        {hasSource && (
          <div
            role="tablist"
            aria-label="Sumber"
            className="flex gap-2 rounded-full border border-secondary/15 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!isCustom}
              onClick={() => setTab("source")}
              className={`${TAB_BASE} ${!isCustom ? TAB_ACTIVE : TAB_IDLE}`}
            >
              {cfg.sourceTab}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isCustom}
              onClick={() => setTab("custom")}
              className={`${TAB_BASE} ${isCustom ? TAB_ACTIVE : TAB_IDLE}`}
            >
              Custom
            </button>
          </div>
        )}

        {/* key per jenis + tab: pindah tab mereset isian supaya tidak ada nilai nyasar */}
        {isCustom ? (
          <CustomForm
            key={`${bookingId}-${kind}-custom`}
            kind={kind}
            bookingId={bookingId}
            timezone={timezone}
            onClose={onClose}
            onDone={done}
          />
        ) : kind === "cost" ? (
          <CostSourceForm
            key={`${bookingId}-cost-source`}
            bookingId={bookingId}
            existing={existing}
            onClose={onClose}
            onDone={done}
          />
        ) : (
          <TemplatePanel
            key={`${bookingId}-${kind}-source`}
            kind={kind}
            bookingId={bookingId}
            existing={existing}
            onClose={onClose}
            onDone={done}
          />
        )}
      </div>
    </ResponsiveModal>
  );
}
