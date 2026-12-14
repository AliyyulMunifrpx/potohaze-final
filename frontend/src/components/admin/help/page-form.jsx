"use client";

// Taruh sebagai components/admin/help-page-form.jsx
// Form halaman bantuan (buat dan ubah) + editor blok + pratinjau. Tanpa <form>: Enter tidak mengirim apa pun.
// PATCH hanya berisi field yang berubah; `key` tidak bisa diubah setelah dibuat.

import { useMemo, useState } from "react";
import Button from "../../button.jsx";
import Input from "../../input-field.jsx";
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import HelpBlocksView from "../../help/help-blocks-view.jsx";
import HelpBlocksEditor from "./blocks-editor.jsx";
import {
  KEY_PATTERN,
  LIMITS,
  blockNumberFromPath,
  blocksByteSize,
  compileBlocks,
  getBlockProblems,
  readDetails,
  rowsToPreviewBlocks,
} from "./blocks-model.js";

/** Error API -> { message, detail } untuk kotak error di form. */
export function toServerError(err) {
  const apiError = normalizeApiError(err);
  const details = readDetails(err);

  switch (apiError.code) {
    case "HELP_BLOCKS_INVALID": {
      const n = blockNumberFromPath(details.path);
      return {
        message: "Isi bantuan ditolak server.",
        detail: [n ? `Blok ${n}` : details.path, details.reason]
          .filter(Boolean)
          .join(": "),
      };
    }
    case "HELP_ASSET_NOT_FOUND":
      return {
        message: "Ada gambar yang tidak ditemukan di perpustakaan.",
        detail: "Pilih ulang gambarnya (mungkin sudah dihapus).",
      };
    case "HELP_PAGE_KEY_TAKEN":
      return {
        message: "Key sudah dipakai halaman bantuan lain.",
        detail: "Pakai key yang berbeda.",
      };
    default:
      return { message: apiError.message, detail: apiError.detail ?? "" };
  }
}

function CheckRow({ checked, onChange, disabled, children }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-secondary">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        className="h-4 w-4 cursor-pointer accent-accent"
      />
      {children}
    </label>
  );
}

const EMPTY_FORM = { key: "", title: "", sortOrder: "0", isActive: true };

/**
 * props:
 *  - mode: "create" | "edit"
 *  - initial: { form, rows } untuk edit (dibaca sekali saat pertama tampil)
 *  - original: objek halaman dari server (edit; untuk mencari field yang berubah)
 *  - isPending, serverError ({ message, detail } | null)
 *  - onSubmit(payload): create -> body POST lengkap; edit -> body PATCH berisi field yang berubah saja
 *  - onCancel
 */
export default function HelpPageForm({
  mode = "create",
  initial,
  original,
  isPending = false,
  serverError = null,
  onSubmit,
  onCancel,
}) {
  const isEdit = mode === "edit";
  const [form, setForm] = useState(() => ({
    ...EMPTY_FORM,
    ...(initial?.form ?? {}),
  }));
  const [rows, setRows] = useState(() => initial?.rows ?? []);
  // isi saat form dibuka (lewat compileBlocks juga), supaya "berubah atau tidak" adil
  const [baseline] = useState(() =>
    initial?.rows ? JSON.stringify(compileBlocks(initial.rows)) : null,
  );

  const setValue = (name) => (e) =>
    setForm((prev) => ({
      ...prev,
      [name]: e.target.type === "checkbox" ? e.target.checked : e.target.value,
    }));

  const key = form.key.trim();
  const title = form.title.trim();
  const sortOrder = form.sortOrder === "" ? 0 : Number(form.sortOrder);

  const compiled = useMemo(() => compileBlocks(rows), [rows]);
  const blocksChanged = isEdit && JSON.stringify(compiled) !== baseline;
  const previewBlocks = useMemo(() => rowsToPreviewBlocks(rows), [rows]);

  const problems = useMemo(() => {
    const list = [];
    if (!isEdit) {
      if (!key) list.push("Key wajib diisi.");
      else if (!KEY_PATTERN.test(key)) {
        list.push(
          "Key: huruf kecil, angka, dan tanda hubung (-); diawali huruf; 2-60 karakter.",
        );
      }
    }
    if (!title) list.push("Judul wajib diisi.");
    else if (title.length > LIMITS.title)
      list.push(`Judul maksimal ${LIMITS.title} karakter.`);
    if (
      !Number.isInteger(sortOrder) ||
      sortOrder < 0 ||
      sortOrder > LIMITS.sortOrder
    ) {
      list.push(`Urutan harus bilangan bulat 0 sampai ${LIMITS.sortOrder}.`);
    }
    return [...list, ...getBlockProblems(rows)];
  }, [isEdit, key, title, sortOrder, rows]);

  const handleSubmit = () => {
    if (isPending) return;
    if (problems.length > 0) {
      notify.error(problems[0]);
      return;
    }

    if (!isEdit) {
      onSubmit({
        key,
        title,
        blocks: compiled,
        is_active: form.isActive,
        sort_order: sortOrder,
      });
      return;
    }

    // PATCH: hanya yang berubah. `blocks` menggantikan seluruh isi, jadi dikirim utuh kalau ada yang berubah.
    const patch = {};
    if (title !== original?.title) patch.title = title;
    if (sortOrder !== (original?.sort_order ?? 0)) patch.sort_order = sortOrder;
    if (form.isActive !== (original?.is_active !== false))
      patch.is_active = form.isActive;
    if (blocksChanged) patch.blocks = compiled;

    if (Object.keys(patch).length === 0) {
      notify.error("Belum ada yang diubah");
      return;
    }
    onSubmit(patch);
  };

  return (
    <div className="flex min-h-full w-full flex-col gap-4 bg-surface">
      <p className="text-2xl font-semibold text-secondary">
        {isEdit ? "Edit Halaman Bantuan" : "Buat Halaman Bantuan"}
      </p>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* KIRI: isian */}
        <div className="flex min-w-0 flex-col gap-4">
          <Input
            name="help-key"
            label="Key (tidak bisa diubah setelah dibuat)"
            placeholder="booking-detail"
            value={form.key}
            onChange={setValue("key")}
            disabled={isPending || isEdit}
          />
          {!isEdit && (
            <p className="-mt-2 text-sm text-secondary/60">
              Harus sama persis dengan key yang dipakai frontend di halaman itu
              (satu key per halaman, bukan path URL). Tombol &quot;?&quot; hanya
              muncul kalau key-nya ada di daftar bantuan yang aktif.
            </p>
          )}
          <Input
            name="help-title"
            label="Judul"
            placeholder="Dashboard"
            value={form.title}
            onChange={setValue("title")}
            disabled={isPending}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <Input
                type="number"
                name="help-sort"
                label="Urutan (kecil tampil duluan)"
                value={form.sortOrder}
                onChange={setValue("sortOrder")}
                disabled={isPending}
              />
            </div>
          </div>
          <CheckRow
            checked={form.isActive}
            onChange={setValue("isActive")}
            disabled={isPending}
          >
            Aktif (tombol &quot;?&quot; muncul untuk user)
          </CheckRow>
          {isEdit && !form.isActive && (
            <p className="-mt-2 text-sm text-secondary/60">
              Nonaktif = tombol &quot;?&quot; hilang di halaman itu. Isinya
              tidak dihapus.
            </p>
          )}

          <HelpBlocksEditor
            rows={rows}
            setRows={setRows}
            disabled={isPending}
          />
        </div>

        {/* KANAN: pratinjau */}
        <aside className="min-w-0">
          <div className="sticky top-2 flex flex-col gap-3 rounded-2xl bg-primary p-4">
            <p className="text-sm text-secondary/60">
              Pratinjau (seperti yang dilihat user)
            </p>
            <p className="text-xl font-semibold text-secondary">
              {title || "Judul halaman"}
            </p>
            {previewBlocks.length === 0 ? (
              <p className="text-sm text-secondary/50">
                Isi blok di sebelah kiri, hasilnya muncul di sini.
              </p>
            ) : (
              <HelpBlocksView blocks={previewBlocks} />
            )}
          </div>
        </aside>
      </div>

      <p className="text-sm text-secondary/60">
        Ukuran isi: {blocksByteSize(compiled)} / {LIMITS.bytes} byte
      </p>

      {problems.length > 0 && (
        <ul className="list-disc rounded-xl bg-accent/10 p-4 pl-8 text-sm text-secondary">
          {problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}

      {serverError && (
        <div className="rounded-xl bg-destructive/10 p-4 text-destructive">
          <p className="font-medium">{serverError.message}</p>
          {serverError.detail && (
            <p className="mt-1 text-sm">{serverError.detail}</p>
          )}
        </div>
      )}

      <div className="flex gap-3 sm:max-w-md">
        <Button
          type="button"
          className="w-full"
          label={
            isPending
              ? "Menyimpan..."
              : isEdit
                ? "Simpan Perubahan"
                : "Simpan Halaman"
          }
          disabled={isPending}
          onClick={handleSubmit}
        />
        <Button
          type="button"
          secondary
          className="w-full"
          label="Batal"
          disabled={isPending}
          onClick={onCancel}
        />
      </div>
    </div>
  );
}
