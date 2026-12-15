"use client";

// Taruh di components/package/package-form.jsx
// Form buat / ubah paket + editor item (isi paket). Dipakai halaman create dan edit.
// Tidak memakai <form>, jadi Enter di kolom isian tidak mengirim apa pun; semua tombol type="button".

import { useMemo, useState } from "react";
import { IoChevronDown, IoChevronUp, IoClose } from "react-icons/io5";
import Button from "../../button.jsx";
import Input from "../../input-field.jsx";
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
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

/**
 * props:
 *  - mode: "create" | "edit"
 *  - initial: { form, items } untuk edit (dibaca sekali saat pertama tampil)
 *  - original: objek paket dari server (edit; untuk mencari field yang berubah)
 *  - isPending, serverError ({ message, detail, upgrade } | null)
 *  - onSubmit(payload): create -> body POST; edit -> body PATCH berisi field yang berubah saja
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
  const [form, setForm] = useState(() => ({
    ...EMPTY_FORM,
    ...(initial?.form ?? {}),
  }));
  const [rows, setRows] = useState(() => initial?.items ?? []);

  // Tag hanya boleh dipegang satu paket: kalau ada paket LAIN yang bertag, beri tahu tag-nya akan pindah.
  const { data: listData } = usePackages();
  const tagHolder = useMemo(
    () =>
      (listData?.data ?? []).find((p) => p.tag && p.id !== original?.id) ??
      null,
    [listData, original?.id],
  );

  const setValue = (name) => (e) =>
    setForm((prev) => ({
      ...prev,
      [name]: e.target.type === "checkbox" ? e.target.checked : e.target.value,
    }));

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

  const tag = form.tag.trim();
  const priceNumber = form.price === "" ? null : Number(form.price);

  const problems = useMemo(() => {
    const list = [];
    if (!form.name.trim()) list.push("Nama paket wajib diisi.");
    else if (form.name.trim().length > 100)
      list.push("Nama paket maksimal 100 karakter.");
    if (priceNumber === null)
      list.push("Harga wajib diisi (isi 0 kalau gratis).");
    else if (
      !Number.isInteger(priceNumber) ||
      priceNumber < 0 ||
      priceNumber > MAX_PRICE
    ) {
      list.push("Harga harus bilangan bulat 0 sampai 500.000.000.");
    }
    if (tag.length > 30) list.push("Tag maksimal 30 karakter.");
    if (rows.length > MAX_ITEMS) list.push(`Maksimal ${MAX_ITEMS} item.`);
    rows.forEach((r, i) => {
      const name = r.name.trim();
      const note = r.note.trim();
      if (!name && !note) return; // baris kosong dibuang
      if (!name) list.push(`Item ${i + 1}: nama wajib diisi.`);
      if (name.length > 150)
        list.push(`Item ${i + 1}: nama maksimal 150 karakter.`);
      if (note.length > 500)
        list.push(`Item ${i + 1}: catatan maksimal 500 karakter.`);
    });
    return list;
  }, [form.name, priceNumber, tag, rows]);

  const handleSubmit = () => {
    if (isPending) return;
    if (problems.length > 0) {
      notify.error(problems[0]);
      return;
    }
    const name = form.name.trim();
    const items = rowsToItems(rows);

    if (!isEdit) {
      onSubmit({
        name,
        price: priceNumber,
        is_active: form.isActive,
        items,
        ...(tag && { tag }),
      });
      return;
    }

    // PATCH: hanya yang berubah. Tag dikosongkan = null (lepas tag); items dikirim utuh kalau berubah.
    const patch = {};
    if (name !== original?.name) patch.name = name;
    if (priceNumber !== Number(original?.price)) patch.price = priceNumber;
    if (form.isActive !== (original?.is_active !== false))
      patch.is_active = form.isActive;
    if (tag !== (original?.tag ?? "")) patch.tag = tag || null;
    if (JSON.stringify(items) !== JSON.stringify(serverItems(original?.items)))
      patch.items = items;

    if (Object.keys(patch).length === 0) {
      notify.error("Belum ada yang diubah");
      return;
    }
    onSubmit(patch);
  };

  return (
    <div className="flex min-h-full w-full max-w-2xl flex-col gap-4 bg-surface">
      <p className="text-2xl font-semibold text-secondary">
        {isEdit ? "Edit Paket" : "Buat Paket"}
      </p>

      <Input
        name="package-name"
        label="Nama paket"
        placeholder="Paket Wisuda Silver"
        value={form.name}
        onChange={setValue("name")}
        disabled={isPending}
      />
      <div className="flex flex-col gap-1">
        <Input
          type="number"
          name="package-price"
          label="Harga (rupiah)"
          placeholder="300000"
          value={form.price}
          onChange={setValue("price")}
          disabled={isPending}
        />
        {priceNumber !== null && Number.isFinite(priceNumber) && (
          <p className="text-sm text-secondary/60">
            {formatRupiah(priceNumber)}
          </p>
        )}
        {isEdit && (
          <p className="text-sm text-secondary/60">
            Harga baru hanya berlaku untuk booking berikutnya. Booking lama
            tetap memakai harga saat dibuat.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <Input
          name="package-tag"
          label="Tag (opsional, maks 30 karakter)"
          placeholder="Best Seller"
          value={form.tag}
          onChange={setValue("tag")}
          disabled={isPending}
        />
        <p className="text-sm text-secondary/60">
          Cuma satu paket yang boleh bertag. Kosongkan untuk tanpa tag.
        </p>
        {tag && tagHolder && (
          <div className="rounded-xl bg-accent/10 p-3 text-sm text-secondary">
            Tag akan dipindah dari paket{" "}
            <span className="font-medium">{tagHolder.name}</span> (tag &quot;
            {tagHolder.tag}&quot;). Paket itu jadi tanpa tag.
          </div>
        )}
      </div>

      <CheckRow
        checked={form.isActive}
        onChange={setValue("isActive")}
        disabled={isPending}
      >
        Aktif (bisa dipilih di booking baru)
      </CheckRow>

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

      {problems.length > 0 && (
        <ul className="list-disc rounded-xl bg-accent/10 p-4 pl-8 text-sm text-secondary">
          {problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}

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

      <div className="flex gap-3">
        <Button
          type="button"
          className="w-full"
          label={
            isPending
              ? "Menyimpan..."
              : isEdit
                ? "Simpan Perubahan"
                : "Simpan Paket"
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
