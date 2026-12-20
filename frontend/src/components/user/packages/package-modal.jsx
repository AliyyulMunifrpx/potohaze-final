"use client";

// Taruh sebagai components/user/packages/package-modal.jsx
// Modal buat / ubah paket, polanya sama dengan CustomerModal:
//   <PackageModal open onClose />            -> paket baru (dipanggil dari TopbarActions)
//   <PackageModal open onClose pkg={paket} /> -> ubah paket (dipanggil dari halaman daftar)
//
// Kolom paket (nama, harga, tag, status, tampil publik) + tombol Simpan/Batal memakai komponen <Form>.
// Editor "isi paket" (daftar item yang bisa ditambah, dihapus, dan diurutkan) tidak muat di `fields`,
// jadi dibuat terpisah di atas Form dan dibaca dari state saat submit.

import { useMemo, useState } from "react";
import { IoChevronDown, IoChevronUp, IoClose } from "react-icons/io5";
import Form from "../../form.jsx";
import Button from "../../button.jsx";
import Input from "../../input-field.jsx";
import ResponsiveModal from "../../responsive-modal.jsx";
import notify from "../../../lib/notify.js";
import { fieldError, toFormError } from "../../../lib/form-errors.js";
import { formatRupiahInput, parseRupiahInput } from "../../../lib/format.js";
import { trim, maxLen } from "../../../lib/validate.js";
import { toList } from "../../../lib/to-list.js";
import {
  useCreatePackage,
  usePackages,
  useUpdatePackage,
} from "../../../features/user/package/hooks.js";
import { useBusiness } from "../../../features/user/business/hooks.js";
import { refreshCompro } from "../../../app/actions.js"; // sesuaikan path actions.js

const MAX_PRICE = 500_000_000;
const MAX_ITEMS = 100;

const STATUS_OPTIONS = [
  { value: "active", label: "Aktif (bisa dipilih di booking baru)" },
  { value: "inactive", label: "Nonaktif" },
];

const PUBLIC_OPTIONS = [
  { value: "show", label: "Tampil (form booking dan company profile)" },
  { value: "hide", label: "Disembunyikan (paket internal)" },
];

const uid = () => Math.random().toString(36).slice(2, 10);
const newRow = () => ({ uid: uid(), name: "", note: "", is_active: true });

// Item dari server -> baris editor (id item dibuang: server mengganti id tiap penggantian daftar)
const toRows = (items) =>
  (items ?? []).map((i) => ({
    uid: uid(),
    name: i.name ?? "",
    note: i.note ?? "",
    is_active: i.is_active !== false,
  }));

// Baris editor -> item yang dikirim. Baris yang sama sekali kosong dibuang.
const toItems = (rows) =>
  rows
    .filter((r) => r.name.trim() || r.note.trim())
    .map((r) => ({
      name: r.name.trim(),
      ...(r.note.trim() && { note: r.note.trim() }),
      is_active: r.is_active,
    }));

// Pesan masalah pertama di daftar item, atau null kalau aman.
const rowsProblem = (rows) => {
  if (rows.length > MAX_ITEMS) return `Maksimal ${MAX_ITEMS} item.`;

  for (let i = 0; i < rows.length; i += 1) {
    const n = rows[i].name.trim();
    const note = rows[i].note.trim();

    if (!n && !note) continue; // baris kosong dibuang
    if (!n) return `Item ${i + 1}: nama wajib diisi.`;
    if (n.length > 150) return `Item ${i + 1}: nama maksimal 150 karakter.`;
    if (note.length > 500)
      return `Item ${i + 1}: catatan maksimal 500 karakter.`;
  }

  return null;
};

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

function IconButton({ label, onClick, disabled, danger, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`rounded-full p-1 disabled:opacity-30 ${danger ? "text-destructive" : "text-secondary"}`}
    >
      {children}
    </button>
  );
}

// Dirender hanya saat modal terbuka, jadi isiannya selalu mulai dari awal (atau dari paket yang diedit).
function PackageModalBody({ pkg, onClose }) {
  const isEdit = Boolean(pkg);

  // Nilai awal Form (dibaca sekali). Harga diformat "Rp 300.000"; centang jadi pilihan.
  const [initialValues] = useState(() => ({
    name: pkg?.name ?? "",
    price:
      pkg?.price == null || pkg.price === ""
        ? ""
        : formatRupiahInput(String(pkg.price)),
    tag: pkg?.tag ?? "",
    status: pkg && pkg.is_active === false ? "inactive" : "active",
    visibility: pkg && pkg.show_public === false ? "hide" : "show",
  }));
  const [rows, setRows] = useState(() => toRows(pkg?.items));

  const { mutateAsync: createPackage, isPending: creating } =
    useCreatePackage();
  const { mutateAsync: updatePackage, isPending: updating } = useUpdatePackage(
    pkg?.id,
  );
  const isPending = creating || updating;
  // slug dipakai untuk membuang cache halaman website
  const { data: business } = useBusiness();

  // Tag hanya boleh dipegang satu paket: kalau ada paket LAIN yang bertag, beri tahu tag-nya akan pindah.
  const { data: listData } = usePackages();
  const tagHolder = useMemo(
    () => toList(listData).find((p) => p.tag && p.id !== pkg?.id) ?? null,
    [listData, pkg?.id],
  );

  const setRow = (key, patch) =>
    setRows((prev) =>
      prev.map((r) => (r.uid === key ? { ...r, ...patch } : r)),
    );
  const moveRow = (i, dir) =>
    setRows((prev) => {
      const next = [...prev];
      [next[i], next[i + dir]] = [next[i + dir], next[i]];
      return next;
    });

  const handleSubmit = async (values) => {
    const cleanName = trim(values.name);
    const tagTrim = trim(values.tag);
    const price = parseRupiahInput(values.price);
    const isActive = values.status !== "inactive";
    const showPublic = values.visibility !== "hide";

    if (!cleanName) throw fieldError("name", "Nama paket wajib diisi.");
    if (price === null)
      throw fieldError("price", "Harga wajib diisi (isi 0 kalau gratis).");
    if (!Number.isInteger(price) || price < 0 || price > MAX_PRICE)
      throw fieldError("price", "Harga harus 0 sampai Rp 500.000.000.");

    const problem = rowsProblem(rows);
    if (problem) throw new Error(problem);

    const items = toItems(rows);

    try {
      if (!isEdit) {
        await createPackage({
          name: cleanName,
          price,
          is_active: isActive,
          show_public: showPublic,
          items,
          ...(tagTrim && { tag: tagTrim }),
        });
        notify.success("Paket berhasil ditambahkan");
      } else {
        // PATCH: hanya yang berubah. Tag dikosongkan = null (lepas tag); items dikirim utuh kalau berubah.
        const patch = {};
        if (cleanName !== pkg.name) patch.name = cleanName;
        if (price !== Number(pkg.price)) patch.price = price;
        if (isActive !== (pkg.is_active !== false)) patch.is_active = isActive;
        if (showPublic !== (pkg.show_public !== false))
          patch.show_public = showPublic;
        if (tagTrim !== (pkg.tag ?? "")) patch.tag = tagTrim || null;
        if (
          JSON.stringify(items) !== JSON.stringify(toItems(toRows(pkg.items)))
        )
          patch.items = items;

        if (Object.keys(patch).length === 0)
          throw new Error("Belum ada yang diubah");

        await updatePackage(patch);
        notify.success("Perubahan disimpan");
      }
    } catch (error) {
      // Error validasi di atas (plain Error) dilempar apa adanya; error API diubah ke bentuk error form
      if (error?.response || error?.code) {
        const formError = toFormError(error);

        notify.error(formError.message);
        throw formError;
      }
      throw error;
    }

    onClose();
    // tanpa await: paket sudah tersimpan, gagal refresh jangan dianggap gagal simpan
    if (business?.slug) refreshCompro(business.slug).catch(console.error);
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
    {
      name: "visibility",
      label: "Tampil di publik",
      type: "select",
      required: true,
      options: PUBLIC_OPTIONS,
      hint: "Paket tampil ke klien kalau aktif dan tampil di publik. Kalau semua paket publik disembunyikan, form booking publik mati sementara.",
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      {/* ITEM */}
      <section className="flex flex-col gap-3 rounded-2xl bg-primary p-3">
        <div>
          <p className="text-lg font-semibold text-secondary">Isi paket</p>
          <p className="text-sm text-secondary/60">
            {rows.length}/{MAX_ITEMS} item. Urutan di sini = urutan tampil.
            Baris kosong tidak disimpan.
          </p>
        </div>

        {rows.map((r, i) => (
          <div
            key={r.uid}
            className="flex flex-col gap-2 rounded-xl bg-surface p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-secondary">Item {i + 1}</p>
              <div className="flex gap-1">
                <IconButton
                  label="Naikkan"
                  disabled={isPending || i === 0}
                  onClick={() => moveRow(i, -1)}
                >
                  <IoChevronUp />
                </IconButton>
                <IconButton
                  label="Turunkan"
                  disabled={isPending || i === rows.length - 1}
                  onClick={() => moveRow(i, 1)}
                >
                  <IoChevronDown />
                </IconButton>
                <IconButton
                  label="Hapus item"
                  danger
                  disabled={isPending}
                  onClick={() =>
                    setRows((prev) => prev.filter((x) => x.uid !== r.uid))
                  }
                >
                  <IoClose />
                </IconButton>
              </div>
            </div>
            <div className="grid gap-2 md:grid-cols-2">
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
            </div>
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
            onClick={() => setRows((prev) => [...prev, newRow()])}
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
        columns={2}
        fields={fields}
        initialValues={initialValues}
        onSubmit={handleSubmit}
        submitLabel={isEdit ? "Simpan perubahan" : "Simpan paket"}
        cancelLabel="Batal"
        onCancel={onClose}
      />
    </div>
  );
}

export default function PackageModal({ open, onClose, pkg }) {
  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title={pkg ? "Edit Paket" : "Paket Baru"}
    >
      {open && (
        <PackageModalBody key={pkg?.id ?? "new"} pkg={pkg} onClose={onClose} />
      )}
    </ResponsiveModal>
  );
}
