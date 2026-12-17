"use client";

// Taruh di components/admin/compro-template-form.jsx
// Form buat template compro: info dasar + builder schema.

import { useMemo, useState } from "react";
import Button from "../../button.jsx";
import Input from "../../input-field.jsx";
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import ComproSchemaEditor from "../compro-schema-editor.jsx";
import {
  compileSchema,
  getSchemaProblems,
  initialSchemaModel,
  schemaByteSize,
  stableStringify,
} from "../compro-schema-model.js";

const KEY_PATTERN = /^[a-z][a-z0-9-]{1,39}$/;

const EMPTY_FORM = {
  key: "",
  name: "",
  description: "",
  previewUrl: "",
  sortOrder: "0",
  proRequired: false,
  isActive: true,
};

// Error API -> { message, detail } untuk kotak error di form.
// normalizeApiError hanya meneruskan `errors.detail`. Info letak salah dari validator schema
// (TEMPLATE_SCHEMA_INVALID: `details: { path, reason }`) dibaca langsung dari body. Lokasi persisnya
// di body kutebak: errors.details atau details. Cek responsnya di tab Network.
export function toServerError(err) {
  const apiError = normalizeApiError(err);
  const body = err?.response?.data;
  const d = body?.errors?.details ?? body?.details;
  const detail = d?.path ? `${d.path}: ${d.reason}` : (apiError.detail ?? "");
  return { message: apiError.message, detail };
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

/**
 * props:
 *  - mode: "create" | "edit"
 *  - initial: { form, model } (untuk edit; dibaca sekali saat pertama tampil)
 *  - original: objek template dari server (untuk edit; dipakai mencari field yang berubah)
 *  - warnings: string[] peringatan saat memuat schema lama ke builder (edit)
 *  - isPending, serverError ({ message, detail } | null)
 *  - onSubmit(payload): create -> body POST lengkap; edit -> body PATCH berisi field yang berubah saja
 *  - onCancel
 */
export default function ComproTemplateForm({
  mode = "create",
  initial,
  original,
  warnings = [],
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
  const [model, setModel] = useState(
    () => initial?.model ?? initialSchemaModel(),
  );
  // schema saat form dibuka, hasil lewat builder juga, supaya "berubah atau tidak" adil
  const [baselineSchema] = useState(() =>
    initial?.model ? stableStringify(compileSchema(initial.model)) : null,
  );

  const setFormValue = (name) => (e) =>
    setForm((prev) => ({
      ...prev,
      [name]: e.target.type === "checkbox" ? e.target.checked : e.target.value,
    }));

  const schema = useMemo(() => compileSchema(model), [model]);
  const problems = useMemo(() => getSchemaProblems(model), [model]);
  const bytes = useMemo(() => schemaByteSize(model), [model]);
  const proChangedToPro = isEdit && form.proRequired && !original?.pro_required;
  const schemaChanged = isEdit && stableStringify(schema) !== baselineSchema;
  const fieldCount = useMemo(
    () =>
      model.theme.length +
      model.sections.reduce((sum, s) => sum + s.fields.length, 0),
    [model],
  );

  // Enter di kolom isian tidak boleh mengirim form (sering terjadi otomatis setelah mengetik angka).
  const blockEnterSubmit = (e) => {
    if (
      e.key === "Enter" &&
      e.target.tagName === "INPUT" &&
      e.target.type !== "file"
    ) {
      e.preventDefault();
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (isPending) return;

    const key = form.key.trim();
    const name = form.name.trim();
    const description = form.description.trim();
    const previewUrl = form.previewUrl.trim();

    if (!name || (!isEdit && !key)) {
      notify.error(isEdit ? "Nama wajib diisi" : "Key dan nama wajib diisi");
      return;
    }
    if (!isEdit && !KEY_PATTERN.test(key)) {
      notify.error(
        "Key: huruf kecil, angka, dan strip (-), diawali huruf, 2-40 karakter",
      );
      return;
    }
    if (problems.length > 0) {
      notify.error(problems[0]);
      return;
    }

    if (isEdit) {
      // PATCH: hanya kirim yang berubah. Kosongkan deskripsi / pratinjau dikirim sebagai null.
      const sortOrder = Number.parseInt(form.sortOrder, 10) || 0;
      const patch = {};
      if (name !== (original?.name ?? "")) patch.name = name;
      if (description !== (original?.description ?? ""))
        patch.description = description || null;
      if (previewUrl !== (original?.preview_url ?? ""))
        patch.preview_url = previewUrl || null;
      if (sortOrder !== (original?.sort_order ?? 0))
        patch.sort_order = sortOrder;
      if (form.proRequired !== !!original?.pro_required)
        patch.pro_required = form.proRequired;
      if (form.isActive !== (original?.is_active !== false))
        patch.is_active = form.isActive;
      if (schemaChanged) patch.schema = schema;

      if (Object.keys(patch).length === 0) {
        notify.error("Belum ada yang diubah");
        return;
      }
      onSubmit(patch);
      return;
    }

    onSubmit({
      key,
      name,
      pro_required: form.proRequired,
      is_active: form.isActive,
      sort_order: Number.parseInt(form.sortOrder, 10) || 0,
      schema,
      ...(description && { description }),
      ...(previewUrl && { preview_url: previewUrl }),
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={blockEnterSubmit}
      noValidate
      className="grid min-h-full w-full gap-6 bg-surface lg:grid-cols-2"
    >
      {/* KIRI: info dasar + builder schema */}
      <div className="flex flex-col gap-4">
        <p className="text-2xl font-semibold text-secondary">
          {isEdit ? "Edit Template Compro" : "Buat Template Compro"}
        </p>

        <Input
          name="key"
          label="Key (tidak bisa diubah setelah dibuat)"
          placeholder="minimalis"
          value={form.key}
          onChange={setFormValue("key")}
          disabled={isPending || isEdit}
        />
        {!isEdit && (
          <p className="-mt-2 text-sm text-secondary/60">
            Frontend memakai key ini untuk memilih komponen tampilan. Pastikan
            komponen untuk key ini sudah dibuat dan didaftarkan sebelum template
            dipakai user.
          </p>
        )}
        {isEdit && (
          <p className="-mt-2 text-sm text-secondary/60">
            Dipakai {original?.profiles_using ?? 0} compro · schema v
            {original?.schema_version ?? 1}
          </p>
        )}
        <Input
          name="name"
          label="Nama"
          placeholder="Minimalis"
          value={form.name}
          onChange={setFormValue("name")}
          disabled={isPending}
        />
        <Input
          name="description"
          label="Deskripsi (opsional)"
          value={form.description}
          onChange={setFormValue("description")}
          disabled={isPending}
        />
        <Input
          name="preview_url"
          label="URL gambar pratinjau (opsional)"
          placeholder="https://..."
          value={form.previewUrl}
          onChange={setFormValue("previewUrl")}
          disabled={isPending}
        />
        <Input
          type="number"
          name="sort_order"
          label="Urutan (kecil tampil duluan)"
          value={form.sortOrder}
          onChange={setFormValue("sortOrder")}
          disabled={isPending}
        />

        <CheckRow
          checked={form.proRequired}
          onChange={setFormValue("proRequired")}
          disabled={isPending}
        >
          Khusus akun trial / PRO
        </CheckRow>
        {isEdit && (
          <p className="-mt-2 text-sm text-secondary/60">
            Berlaku juga untuk compro yang sudah memakai template ini: dari
            gratis ke PRO akan mematikan compro akun free yang sedang memakainya
            (halaman publik 404, edit dan publish ditolak). Dikembalikan ke
            gratis, compro itu hidup lagi.
          </p>
        )}
        {proChangedToPro && (
          <div className="rounded-xl bg-accent/10 p-4 text-sm text-secondary">
            Template ini dijadikan khusus PRO. Compro akun free yang memakainya
            {(original?.profiles_using ?? 0) > 0
              ? ` (dari ${original.profiles_using} compro yang memakai template ini)`
              : ""}{" "}
            akan mati sampai akunnya trial / PRO lagi atau pindah ke template
            gratis.
          </div>
        )}
        <CheckRow
          checked={form.isActive}
          onChange={setFormValue("isActive")}
          disabled={isPending}
        >
          {isEdit
            ? "Aktif (tampil di pilihan user baru)"
            : "Aktif (langsung muncul di pilihan user)"}
        </CheckRow>
        {isEdit && (
          <p className="-mt-2 text-sm text-secondary/60">
            Dinonaktifkan = hilang dari pilihan user baru. Compro yang sudah
            memakainya tetap jalan.
          </p>
        )}

        {warnings.length > 0 && (
          <div className="rounded-xl bg-accent/10 p-4 text-sm text-secondary">
            <ul className="list-disc pl-5">
              {warnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        )}

        <ComproSchemaEditor model={model} setModel={setModel} />

        {schemaChanged && (
          <div className="rounded-xl bg-accent/10 p-4 text-sm text-secondary">
            Schema berubah: versi schema naik 1. Draft user yang sudah ada dan
            halaman yang sedang tayang tidak berubah. Menambah field wajib: user
            lama baru kena saat publish berikutnya. Menghapus field: key lama
            dibuang saat publish. Mengganti tipe atau batasan: nilai lama yang
            tidak cocok ditolak saat simpan atau publish.
            {(original?.profiles_using ?? 0) > 0
              ? ` Dipakai ${original.profiles_using} compro.`
              : ""}
          </div>
        )}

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
              <p className="mt-1 font-mono text-xs">{serverError.detail}</p>
            )}
          </div>
        )}

        <div className="flex gap-3">
          <Button
            type="submit"
            className="w-full"
            label={
              isPending
                ? "Menyimpan..."
                : isEdit
                  ? "Simpan Perubahan"
                  : "Simpan Template"
            }
            disabled={isPending}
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

      {/* KANAN: ringkasan + JSON hasil (ikut tergulung) */}
      <div className="flex flex-col gap-4 self-start lg:sticky lg:top-2">
        <div className="flex max-w-md flex-col gap-1 rounded-2xl bg-secondary/5 p-4 text-secondary">
          <p className="font-semibold">Ringkasan schema</p>
          <p className="text-sm text-secondary/70">
            {model.sections.length} bagian · {fieldCount} field ·{" "}
            {(bytes / 1024).toFixed(1)} KB dari 64 KB
          </p>
          <p className="text-sm text-secondary/70">
            {problems.length === 0
              ? "Tidak ada masalah, siap disimpan."
              : `${problems.length} hal perlu dibereskan sebelum disimpan.`}
          </p>
        </div>

        <details className="max-w-md rounded-2xl bg-secondary/5 p-4 text-secondary">
          <summary className="cursor-pointer">
            Lihat JSON schema (yang dikirim ke backend)
          </summary>
          <pre className="mt-3 max-h-[28rem] overflow-auto rounded-xl bg-surface p-3 text-xs">
            {JSON.stringify(schema, null, 2)}
          </pre>
        </details>
      </div>
    </form>
  );
}
