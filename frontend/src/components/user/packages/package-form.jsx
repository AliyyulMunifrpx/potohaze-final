"use client";

// Taruh di components/package/package-form.jsx
// Form buat / ubah paket + editor item (isi paket). Dipakai halaman create dan edit.
// Kolom paket (nama, harga, tag, status) + tombol Simpan/Batal memakai komponen Form.
// Editor item bentuknya daftar dinamis, jadi dibuat terpisah dan dibaca dari state saat submit.

import { useMemo, useState } from "react";
import { IoChevronDown, IoChevronUp, IoClose } from "react-icons/io5";
import Form from "../../form.jsx";
import Button from "../../button.jsx";
import Input from "../../input-field.jsx";
import { normalizeApiError } from "../../../lib/api/errors.js";
import { fieldError } from "../../../lib/form-errors.js";
import { formatRupiahInput, parseRupiahInput } from "../../../lib/format.js";
import { trim, maxLen } from "../../../lib/validate.js";
import { usePackages } from "../../../features/user/package/hooks.js";

// GANTI kalau halaman paket di proyekmu ada di path lain (dipakai semua halaman paket untuk navigasi).
export const PACKAGES_PATH = "/packages";

const MAX_PRICE = 500_000_000;
const MAX_ITEMS = 100;

export const formatRupiah = (n) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(n) || 0);

const uid = () => Math.random().toString(36).slice(2, 10);
const newItem = () => ({ uid: uid(), name: "", note: "", is_active: true });

// Item dari server -> baris editor (id item dibuang: server mengganti id tiap penggantian daftar)
export const itemsToRows = (items) =>
  (items ?? []).map((i) => ({
    uid: uid(),
    name: i.name ?? "",
    note: i.note ?? "",
    is_active: i.is_active !== false,
  }));

// Baris editor -> item yang dikirim. Baris yang sama sekali kosong dibuang.
const rowsToItems = (rows) =>
  rows
    .filter((r) => r.name.trim() || r.note.trim())
    .map((r) => ({
      name: r.name.trim(),
      ...(r.note.trim() && { note: r.note.trim() }),
      is_active: r.is_active,
    }));

const serverItems = (items) => rowsToItems(itemsToRows(items));

// Mengembalikan pesan masalah pertama di daftar item, atau null kalau aman.
const rowsProblem = (rows) => {
  if (rows.length > MAX_ITEMS) return `Maksimal ${MAX_ITEMS} item.`;

  for (let i = 0; i < rows.length; i += 1) {
    const name = rows[i].name.trim();
    const note = rows[i].note.trim();

    if (!name && !note) continue; // baris kosong dibuang
    if (!name) return `Item ${i + 1}: nama wajib diisi.`;
    if (name.length > 150) return `Item ${i + 1}: nama maksimal 150 karakter.`;
    if (note.length > 500)
      return `Item ${i + 1}: catatan maksimal 500 karakter.`;
  }

  return null;
};

/**
 * Error API -> { message, detail, upgrade } untuk kotak error di form.
 * `details` kubaca di body.errors.details atau body.details (cek tab Network kalau tidak muncul).
 */
export function toServerError(err) {
  const apiError = normalizeApiError(err);
  const body = err?.response?.data;
  const details = body?.errors?.details ?? body?.details ?? {};

  if (apiError.code === "PACKAGE_LIMIT_REACHED") {
    const free = details.plan === "FREE";
    return {
      message: `Batas jumlah paket tercapai${details.limit ? ` (maksimal ${details.limit})` : ""}.`,
      detail: free
        ? "Hapus paket yang tidak dipakai, atau upgrade untuk menambah slot."
        : "Hapus paket yang tidak dipakai untuk mengosongkan slot.",
      upgrade: free,
    };
  }
  if (apiError.code === "PACKAGE_TAG_CONFLICT") {
    return {
      message: "Ada perubahan tag yang bersamaan. Coba simpan sekali lagi.",
      detail: "",
      upgrade: false,
    };
  }
  return {
    message: apiError.message,
    detail: apiError.detail ?? "",
    upgrade: false,
  };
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

const EMPTY_FORM = { name: "", price: "", tag: "", isActive: true };

const STATUS_OPTIONS = [
  { value: "active", label: "Aktif (bisa dipilih di booking baru)" },
  { value: "inactive", label: "Nonaktif" },
];

/**
 * props:
 *  - mode: "create" | "edit"
 *  - initial: { form, items } untuk edit (dibaca sekali saat pertama tampil)
 *  - original: objek paket dari server (edit; untuk mencari field yang berubah)
 *  - isPending, serverError ({ message, detail, upgrade } | null)
 *  - onSubmit(payload): create -> body POST; edit -> body PATCH berisi field yang berubah saja
 *    (boleh async: Form menampilkan status "menyimpan" selama promise berjalan)
 *  - onCancel, onUpgrade
 */
export default function PackageForm({
  mode = "create",
  initial,
  original,
  isPending = false,
  serverError = null,
  onSubmit,
  onCancel,
  onUpgrade,
}) {
  const isEdit = mode === "edit";

  // Nilai awal Form (dibaca sekali). Harga diformat "Rp 300.000", status jadi pilihan.
  const [initialValues] = useState(() => {
    const f = { ...EMPTY_FORM, ...(initial?.form ?? {}) };

    return {
      name: f.name ?? "",
      price:
        f.price === "" || f.price == null
          ? ""
          : formatRupiahInput(String(f.price)),
      tag: f.tag ?? "",
      status: f.isActive === false ? "inactive" : "active",
    };
  });
  const [rows, setRows] = useState(() => initial?.items ?? []);

  // Tag hanya boleh dipegang satu paket: kalau ada paket LAIN yang bertag, beri tahu tag-nya akan pindah.
  const { data: listData } = usePackages();
  const tagHolder = useMemo(
    () =>
      (listData?.data ?? []).find((p) => p.tag && p.id !== original?.id) ??
      null,
    [listData, original?.id],
  );

  const setRow = (uidValue, patch) =>
    setRows((prev) =>
      prev.map((r) => (r.uid === uidValue ? { ...r, ...patch } : r)),
    );
  const moveRow = (i, dir) =>
    setRows((prev) => {
      const next = [...prev];
      [next[i], next[i + dir]] = [next[i + dir], next[i]];
      return next;
    });

  const handleSubmit = async (values) => {
    const name = trim(values.name);
    const tag = trim(values.tag);
    const price = parseRupiahInput(values.price);
    const isActive = values.status !== "inactive";

    if (!name) throw fieldError("name", "Nama paket wajib diisi.");
    if (price === null)
      throw fieldError("price", "Harga wajib diisi (isi 0 kalau gratis).");
    if (!Number.isInteger(price) || price < 0 || price > MAX_PRICE)
      throw fieldError("price", "Harga harus 0 sampai Rp 500.000.000.");

    const problem = rowsProblem(rows);
    if (problem) throw new Error(problem);

    const items = rowsToItems(rows);

    if (!isEdit) {
      await onSubmit({
        name,
        price,
        is_active: isActive,
        items,
        ...(tag && { tag }),
      });
      return;
    }

    // PATCH: hanya yang berubah. Tag dikosongkan = null (lepas tag); items dikirim utuh kalau berubah.
    const patch = {};
    if (name !== original?.name) patch.name = name;
    if (price !== Number(original?.price)) patch.price = price;
    if (isActive !== (original?.is_active !== false))
      patch.is_active = isActive;
    if (tag !== (original?.tag ?? "")) patch.tag = tag || null;
    if (JSON.stringify(items) !== JSON.stringify(serverItems(original?.items)))
      patch.items = items;

    if (Object.keys(patch).length === 0)
      throw new Error("Belum ada yang diubah");

    await onSubmit(patch);
  };

  const fields = [
    {
      name: "name",
      label: "Nama paket",
      placeholder: "Paket Wisuda Silver",
      required: true,
      validate: maxLen(100),
    },
    {
      name: "price",
      label: "Harga (rupiah)",
      type: "text",
      inputMode: "numeric",
      placeholder: "Rp 300.000",
      required: true,
      format: formatRupiahInput,
      hint: isEdit
        ? "Harga baru hanya berlaku untuk booking berikutnya. Booking lama tetap memakai harga saat dibuat."
        : "Isi 0 kalau gratis.",
    },
    {
      name: "tag",
      label: "Tag (opsional, maks 30 karakter)",
      placeholder: "Best Seller",
      validate: maxLen(30),
      hint: "Cuma satu paket yang boleh bertag. Kosongkan untuk tanpa tag.",
    },
    {
      name: "status",
      label: "Status",
      type: "select",
      required: true,
      options: STATUS_OPTIONS,
    },
  ];

  return (
    <div className="flex min-h-full w-full max-w-2xl flex-col gap-4 bg-surface">
      <p className="text-2xl font-semibold text-secondary">
        {isEdit ? "Edit Paket" : "Buat Paket"}
      </p>

      {serverError && (
        <div className="flex flex-col gap-3 rounded-xl bg-destructive/10 p-4 text-destructive">
          <div>
            <p className="font-medium">{serverError.message}</p>
            {serverError.detail && (
              <p className="mt-1 text-sm">{serverError.detail}</p>
            )}
          </div>
          {serverError.upgrade && onUpgrade && (
            <div className="max-w-[200px]">
              <Button type="button" label="Upgrade" onClick={onUpgrade} />
            </div>
          )}
        </div>
      )}

      {/* ITEM */}
      <section className="flex flex-col gap-3 rounded-2xl bg-primary p-4">
        <div>
          <p className="text-xl font-semibold text-secondary">Isi paket</p>
          <p className="text-sm text-secondary/60">
            {rows.length}/{MAX_ITEMS} item · urutan di sini = urutan tampil.
            Baris kosong tidak disimpan.
          </p>
        </div>

        {rows.map((r, i) => (
          <div
            key={r.uid}
            className="flex flex-col gap-3 rounded-xl bg-surface p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-secondary">Item {i + 1}</p>
              <div className="flex gap-1">
                <button
                  type="button"
                  aria-label="Naikkan"
                  disabled={isPending || i === 0}
                  onClick={() => moveRow(i, -1)}
                  className="rounded-full p-1 text-secondary disabled:opacity-30"
                >
                  <IoChevronUp />
                </button>
                <button
                  type="button"
                  aria-label="Turunkan"
                  disabled={isPending || i === rows.length - 1}
                  onClick={() => moveRow(i, 1)}
                  className="rounded-full p-1 text-secondary disabled:opacity-30"
                >
                  <IoChevronDown />
                </button>
                <button
                  type="button"
                  aria-label="Hapus item"
                  disabled={isPending}
                  onClick={() =>
                    setRows((prev) => prev.filter((x) => x.uid !== r.uid))
                  }
                  className="rounded-full p-1 text-destructive disabled:opacity-30"
                >
                  <IoClose />
                </button>
              </div>
            </div>
            <Input
              name={`package-item-${r.uid}-name`}
              label="Nama item"
              placeholder="Foto 20 lembar"
              value={r.name}
              onChange={(e) => setRow(r.uid, { name: e.target.value })}
              disabled={isPending}
            />
            <Input
              name={`package-item-${r.uid}-note`}
              label="Catatan (opsional)"
              placeholder="via Google Drive"
              value={r.note}
              onChange={(e) => setRow(r.uid, { note: e.target.value })}
              disabled={isPending}
            />
            <CheckRow
              checked={r.is_active}
              onChange={(e) => setRow(r.uid, { is_active: e.target.checked })}
              disabled={isPending}
            >
              Item aktif
            </CheckRow>
          </div>
        ))}

        <div className="max-w-[200px]">
          <Button
            type="button"
            secondary
            label="Tambah item"
            disabled={isPending || rows.length >= MAX_ITEMS}
            onClick={() => setRows((prev) => [...prev, newItem()])}
          />
        </div>
      </section>

      {tagHolder && (
        <div className="rounded-xl bg-accent/10 p-3 text-sm text-secondary">
          Tag &quot;{tagHolder.tag}&quot; sekarang dipegang paket{" "}
          <span className="font-medium">{tagHolder.name}</span>. Kalau kolom Tag
          di bawah diisi, tag itu pindah ke paket ini dan paket tersebut jadi
          tanpa tag.
        </div>
      )}

      <Form
        columns={1}
        fields={fields}
        initialValues={initialValues}
        onSubmit={handleSubmit}
        submitLabel={isEdit ? "Simpan Perubahan" : "Simpan Paket"}
        cancelLabel="Batal"
        onCancel={onCancel}
      />
    </div>
  );
}
