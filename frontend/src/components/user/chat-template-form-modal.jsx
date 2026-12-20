"use client";

import { useEffect, useId, useRef, useState } from "react";
import ResponsiveModal from "../responsive-modal.jsx";
import ConfirmModal from "../confirm-modal.jsx";
import Button from "../button.jsx";
import { INPUT_CLASS } from "../editable-field.jsx";
import notify from "../../lib/notify.js";
import { normalizeApiError } from "../../lib/api/errors.js";
import {
  useChatPlaceholders,
  useCreateChatTemplate,
  useUpdateChatTemplate,
  useDeleteChatTemplate,
} from "../../features/user/chat-template/hooks.js";
import {
  KIND_LABELS,
  kindLabel,
  NEEDS_LABELS,
  findUnknownPlaceholders,
  previewBody,
  insertAtCaret,
} from "../../features/user/chat-template/utils.js";

const DEFAULT_MAX_BODY = 2000;
const MAX_NAME = 100;

const emptyForm = {
  kind: "GENERAL",
  name: "",
  body: "",
  isActive: true,
  sortOrder: "0",
};

// Tempat template dipakai: menentukan placeholder mana yang ditawarkan di tombol sisip.
// scope placeholder: "booking" (data satu booking), "client" (tagihan semua booking klien),
// "both" (terisi di keduanya). Hanya memandu, bukan validasi simpan.
const PLACES = [
  { value: "booking", label: "Chat booking", short: "chat booking" },
  { value: "client", label: "Tagih klien", short: "tagih klien" },
  { value: "all", label: "Semua", short: "semua" },
];
const SCOPE_LABELS = {
  booking: "chat booking",
  client: "tagih klien",
  both: "keduanya",
};

// Tebak tempat pakai dari isi template yang sudah ada: hanya placeholder klien -> "client",
// campuran -> "all", selain itu "booking" (paling umum).
function guessPlace(body, placeholders) {
  const keys = [...String(body ?? "").matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
  const scopes = keys.map((k) => placeholders.find((p) => p.key === k)?.scope);

  const hasClient = scopes.includes("client");
  const hasBooking = scopes.includes("booking");

  if (hasClient && hasBooking) return "all";
  if (hasClient) return "client";
  return "booking";
}

// Placeholder yang ditawarkan di tempat ini. Tanpa `scope` (API lama) dianggap cocok di mana saja.
const fitsPlace = (p, place) =>
  place === "all" || !p.scope || p.scope === "both" || p.scope === place;

/*
  template = null    -> buat baru
  template = {...}   -> ubah / hapus template milik user
  initial = {kind, name, body} -> buat baru dengan isi awal (dipakai "Salin" dari
            template bawaan). Harus objek yang stabil (simpan di state), kalau
            tidak form di-reset tiap render.
*/
export default function ChatTemplateFormModal({
  open,
  onClose,
  template,
  initial,
}) {
  const isEdit = Boolean(template);

  const { data: placeholderData } = useChatPlaceholders({ enabled: open });
  const createMutation = useCreateChatTemplate();
  const updateMutation = useUpdateChatTemplate();
  const deleteMutation = useDeleteChatTemplate();

  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // null = otomatis (ditebak dari isi awal template), terisi = dipilih user
  const [pickedPlace, setPickedPlace] = useState(null);

  const bodyRef = useRef(null);
  const kindId = useId();
  const nameId = useId();
  const bodyId = useId();
  const sortId = useId();

  const placeholders = placeholderData?.placeholders ?? [];
  const kinds = placeholderData?.kinds ?? Object.keys(KIND_LABELS);
  const maxBody = placeholderData?.max_body_length ?? DEFAULT_MAX_BODY;

  useEffect(() => {
    if (!open) return;

    const source = template ?? initial;

    setForm({
      kind: source?.kind ?? "GENERAL",
      name: source?.name ?? "",
      body: source?.body ?? "",
      isActive: template ? template.is_active !== false : true,
      sortOrder: String(template?.sort_order ?? 0),
    });
    setPickedPlace(null);
  }, [open, template?.id, initial]);

  const setField = (key) => (value) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  // Tebakan awal memakai isi template saat dibuka (bukan yang sedang diketik), supaya
  // pilihan tidak berpindah sendiri saat mengetik
  const place =
    pickedPlace ?? guessPlace((template ?? initial)?.body, placeholders);
  const visiblePlaceholders = placeholders.filter((p) => fitsPlace(p, place));
  const placeName = PLACES.find((p) => p.value === place)?.short;

  const unknown = findUnknownPlaceholders(form.body, placeholders);
  const preview = previewBody(form.body, placeholders);

  // Placeholder di isi yang tidak terisi di tempat terpilih. Bukan error: dibiarkan apa
  // adanya saat dikirim. Hanya info supaya tidak kaget.
  const usedKeys = new Set(
    [...form.body.matchAll(/\{(\w+)\}/g)].map((m) => m[1]),
  );
  const outOfScope =
    place === "all"
      ? []
      : placeholders.filter((p) => usedKeys.has(p.key) && !fitsPlace(p, place));

  const insertPlaceholder = (key) => {
    const el = bodyRef.current;
    const result = insertAtCaret(
      form.body,
      `{${key}}`,
      el?.selectionStart,
      el?.selectionEnd,
      maxBody,
    );

    if (!result) {
      notify.error(`Isi template maksimal ${maxBody} karakter.`);
      return;
    }

    setField("body")(result.text);

    // Kembalikan fokus dan kursor setelah teks baru dirender
    requestAnimationFrame(() => {
      if (!el) return;
      el.focus();
      el.setSelectionRange(result.caret, result.caret);
    });
  };

  // Saat edit hanya field yang berubah yang dikirim
  const buildPayload = () => {
    const name = form.name.trim();

    if (!name) return { error: "Nama template wajib diisi." };
    if (name.length > MAX_NAME) {
      return { error: `Nama template maksimal ${MAX_NAME} karakter.` };
    }
    if (!form.body.trim()) return { error: "Isi template wajib diisi." };
    if (form.body.length > maxBody) {
      return { error: `Isi template maksimal ${maxBody} karakter.` };
    }

    const sortOrder = Number(form.sortOrder === "" ? 0 : form.sortOrder);
    if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 9999) {
      return { error: "Urutan harus angka bulat 0 sampai 9999." };
    }

    if (unknown.length > 0) {
      return {
        error: `Placeholder tidak dikenal: ${unknown.map((k) => `{${k}}`).join(", ")}.`,
      };
    }

    const next = {
      kind: form.kind,
      name,
      body: form.body,
      is_active: form.isActive,
      sort_order: sortOrder,
    };

    if (!isEdit) return { payload: next };

    const original = {
      kind: template.kind,
      name: template.name,
      body: template.body,
      is_active: template.is_active !== false,
      sort_order: template.sort_order ?? 0,
    };

    const payload = {};
    for (const key of Object.keys(next)) {
      if (next[key] !== original[key]) payload[key] = next[key];
    }

    return { payload };
  };

  const { payload: draftPayload, error: draftError } = buildPayload();
  const canSubmit = isEdit
    ? Boolean(draftError) || Object.keys(draftPayload ?? {}).length > 0
    : form.name.trim() !== "" && form.body.trim() !== "";

  const handleSubmit = async () => {
    if (saving) return;

    const { payload, error } = buildPayload();
    if (error) {
      notify.error(error);
      return;
    }
    if (isEdit && Object.keys(payload).length === 0) return;

    setSaving(true);

    try {
      if (isEdit) {
        await updateMutation.mutateAsync({ id: template.id, payload });
      } else {
        await createMutation.mutateAsync(payload);
      }

      notify.success(
        isEdit ? "Template berhasil diperbarui." : "Template berhasil dibuat.",
      );
      onClose?.();
    } catch (error) {
      notify.error(normalizeApiError(error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!template) return;

    try {
      await deleteMutation.mutateAsync({ id: template.id });

      setConfirmDelete(false);
      notify.success("Template berhasil dihapus.");
      onClose?.();
    } catch (error) {
      setConfirmDelete(false);
      notify.error(normalizeApiError(error).message);
    }
  };

  return (
    <>
      <ResponsiveModal
        open={open}
        onClose={onClose}
        title={
          isEdit
            ? "Ubah Template"
            : initial
              ? "Salin Template"
              : "Template Baru"
        }
        size="lg"
      >
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-1">
              <label htmlFor={nameId} className="text-xs text-secondary/60">
                Nama
              </label>
              <input
                id={nameId}
                maxLength={MAX_NAME}
                value={form.name}
                disabled={saving}
                onChange={(e) => setField("name")(e.target.value)}
                placeholder="Contoh: Minta DP"
                className={INPUT_CLASS}
              />
            </div>

            <div className="flex min-w-0 flex-col gap-1">
              <label htmlFor={kindId} className="text-xs text-secondary/60">
                Jenis
              </label>
              <select
                id={kindId}
                value={form.kind}
                disabled={saving}
                onChange={(e) => setField("kind")(e.target.value)}
                className={`${INPUT_CLASS} cursor-pointer`}
              >
                {kinds.map((kind) => (
                  <option key={kind} value={kind}>
                    {kindLabel(kind)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor={bodyId} className="text-xs text-secondary/60">
                Isi pesan
              </label>
              <span
                className={`text-xs ${
                  form.body.length > maxBody
                    ? "text-destructive"
                    : "text-secondary/50"
                }`}
              >
                {form.body.length}/{maxBody}
              </span>
            </div>

            <textarea
              id={bodyId}
              ref={bodyRef}
              rows={6}
              value={form.body}
              disabled={saving}
              onChange={(e) => setField("body")(e.target.value)}
              placeholder="Halo {panggilan}, untuk mengamankan jadwal {tanggal} mohon DP {dp} ke:&#10;{rekening}"
              className={`${INPUT_CLASS} resize-y`}
            />

            {unknown.length > 0 && (
              <p role="alert" className="text-xs text-destructive">
                Placeholder tidak dikenal:{" "}
                {unknown.map((k) => `{${k}}`).join(", ")}
              </p>
            )}

            {outOfScope.length > 0 && (
              <p role="status" className="text-xs text-secondary/70">
                Di {placeName}, {outOfScope.map((p) => `{${p.key}}`).join(", ")}{" "}
                tidak terisi (hanya untuk{" "}
                {SCOPE_LABELS[outOfScope[0].scope] ?? outOfScope[0].scope}) dan
                akan tampil apa adanya di pesan. Tetap bisa disimpan.
              </p>
            )}
          </div>

          {/* Sisipkan placeholder di posisi kursor */}
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <span className="text-xs text-secondary/60">
                Template ini dipakai di
              </span>
              <div
                role="group"
                aria-label="Tempat template dipakai"
                className="flex flex-wrap gap-1.5"
              >
                {PLACES.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={place === option.value}
                    onClick={() => setPickedPlace(option.value)}
                    className={`cursor-pointer rounded-full px-3 py-1 text-xs transition-colors ${
                      place === option.value
                        ? "bg-accent text-primary"
                        : "bg-surface text-secondary/70 hover:text-secondary"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <span className="text-xs text-secondary/60">
              Klik untuk menyisipkan placeholder. Garis putus-putus = hanya
              terisi kalau datanya ada.
            </span>

            {placeholders.length === 0 ? (
              <div
                aria-busy="true"
                className="h-12 animate-pulse rounded-lg bg-secondary/10"
              />
            ) : (
              <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto rounded-lg border border-secondary/15 bg-surface p-2">
                {visiblePlaceholders.map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    disabled={saving}
                    // supaya kursor di textarea tidak hilang saat tombol ditekan
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => insertPlaceholder(p.key)}
                    title={`${p.description}. Contoh: ${p.example}${
                      p.scope
                        ? ` (dipakai di: ${SCOPE_LABELS[p.scope] ?? p.scope})`
                        : ""
                    }${
                      p.needs ? ` (${NEEDS_LABELS[p.needs] ?? p.needs})` : ""
                    }`}
                    className={`cursor-pointer rounded-full border bg-primary px-2.5 py-1 text-xs text-secondary transition-colors hover:bg-accent hover:text-primary disabled:opacity-50 ${
                      p.needs
                        ? "border-dashed border-secondary/40"
                        : "border-secondary/15"
                    }`}
                  >
                    {`{${p.key}}`}
                  </button>
                ))}
              </div>
            )}
          </div>

          {form.body.trim() && (
            <div className="flex flex-col gap-1">
              <span className="text-xs text-secondary/60">
                Pratinjau (data contoh)
              </span>
              <p className="whitespace-pre-wrap break-words rounded-lg border border-secondary/15 bg-surface p-3 text-sm">
                {preview}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-1">
              <label htmlFor={sortId} className="text-xs text-secondary/60">
                Urutan (0-9999, makin kecil makin atas)
              </label>
              <input
                id={sortId}
                type="number"
                inputMode="numeric"
                min={0}
                max={9999}
                step={1}
                value={form.sortOrder}
                disabled={saving}
                onChange={(e) => setField("sortOrder")(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>

            <label className="flex w-fit cursor-pointer items-center gap-2 pb-2 text-sm">
              <input
                type="checkbox"
                checked={form.isActive}
                disabled={saving}
                onChange={(e) => setField("isActive")(e.target.checked)}
                className="size-4 cursor-pointer accent-accent"
              />
              Aktif (muncul saat kirim chat)
            </label>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div>
              {isEdit && (
                <Button
                  type="button"
                  cancel
                  label="Hapus"
                  disabled={saving || deleteMutation.isPending}
                  onClick={() => setConfirmDelete(true)}
                />
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                cancel
                label="Batal"
                disabled={saving}
                onClick={onClose}
              />
              <Button
                type="button"
                label={saving ? "Menyimpan..." : "Simpan"}
                disabled={!canSubmit || saving}
                onClick={handleSubmit}
              />
            </div>
          </div>
        </div>
      </ResponsiveModal>

      <ConfirmModal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Hapus template?"
        message={`Template ${template?.name ?? ""} akan dihapus. Pesan yang sudah dikirim tidak terpengaruh.`}
        confirmLabel="Hapus"
        busyLabel="Menghapus..."
        onConfirm={handleDelete}
      />
    </>
  );
}
