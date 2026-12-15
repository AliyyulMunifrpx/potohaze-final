"use client";

// Taruh sebagai components/user/packages/package-modal.jsx
// Modal buat / ubah paket, polanya sama dengan CustomerModal:
//   <PackageModal open onClose />            -> paket baru (dipanggil dari TopbarActions)
//   <PackageModal open onClose pkg={paket} /> -> ubah paket (dipanggil dari halaman daftar)
//
// Tidak memakai komponen <Form> karena ada editor "isi paket" (daftar item yang bisa ditambah, dihapus,
// dan diurutkan) yang tidak muat di `fields`. Tanpa <form>, jadi Enter di kolom isian tidak mengirim apa pun.

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { IoChevronDown, IoChevronUp, IoClose } from "react-icons/io5";
import Button from "../../button.jsx";
import Input from "../../input-field.jsx";
import ResponsiveModal from "../../responsive-modal.jsx";
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import { formatRupiah } from "../../../lib/format.js";
import { toList } from "../../../lib/to-list.js";
import {
  useCreatePackage,
  usePackages,
  useUpdatePackage,
} from "../../../features/user/package/hooks.js";

const UPGRADE_HREF = "/pricing"; // GANTI ke halaman upgrade / pilih plan di proyekmu
const MAX_PRICE = 500_000_000;
const MAX_ITEMS = 100;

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

/**
 * Error API -> { message, detail, upgrade }.
 * `details` kubaca di body.errors.details atau body.details (cek tab Network kalau angkanya tidak muncul).
 */
function toServerError(err) {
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
  const router = useRouter();
  const isEdit = Boolean(pkg);

  const [name, setName] = useState(pkg?.name ?? "");
  const [price, setPrice] = useState(pkg ? String(pkg.price ?? "") : "");
  const [tag, setTag] = useState(pkg?.tag ?? "");
  const [isActive, setIsActive] = useState(
    pkg ? pkg.is_active !== false : true,
  );
  const [showPublic, setShowPublic] = useState(
    pkg ? pkg.show_public !== false : true,
  );
  const [rows, setRows] = useState(() => toRows(pkg?.items));
  const [serverError, setServerError] = useState(null);

  const { mutateAsync: createPackage, isPending: creating } =
    useCreatePackage();
  const { mutateAsync: updatePackage, isPending: updating } = useUpdatePackage(
    pkg?.id,
  );
  const isPending = creating || updating;

  // Tag hanya boleh dipegang satu paket: kalau ada paket LAIN yang bertag, beri tahu tag-nya akan pindah.
  const { data: listData } = usePackages();
  const tagHolder = useMemo(
    () => toList(listData).find((p) => p.tag && p.id !== pkg?.id) ?? null,
    [listData, pkg?.id],
  );

  const tagTrim = tag.trim();
  const priceNumber = price === "" ? null : Number(price);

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

  const problems = useMemo(() => {
    const list = [];
    if (!name.trim()) list.push("Nama paket wajib diisi.");
    else if (name.trim().length > 100)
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
    if (tagTrim.length > 30) list.push("Tag maksimal 30 karakter.");
    if (rows.length > MAX_ITEMS) list.push(`Maksimal ${MAX_ITEMS} item.`);
    rows.forEach((r, i) => {
      const n = r.name.trim();
      const note = r.note.trim();
      if (!n && !note) return; // baris kosong dibuang
      if (!n) list.push(`Item ${i + 1}: nama wajib diisi.`);
      if (n.length > 150)
        list.push(`Item ${i + 1}: nama maksimal 150 karakter.`);
      if (note.length > 500)
        list.push(`Item ${i + 1}: catatan maksimal 500 karakter.`);
    });
    return list;
  }, [name, priceNumber, tagTrim, rows]);

  const handleSubmit = async () => {
    if (isPending) return;
    if (problems.length > 0) {
      notify.error(problems[0]);
      return;
    }
    setServerError(null);

    const items = toItems(rows);
    const cleanName = name.trim();

    try {
      if (!isEdit) {
        await createPackage({
          name: cleanName,
          price: priceNumber,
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
        if (priceNumber !== Number(pkg.price)) patch.price = priceNumber;
        if (isActive !== (pkg.is_active !== false)) patch.is_active = isActive;
        if (showPublic !== (pkg.show_public !== false))
          patch.show_public = showPublic;
        if (tagTrim !== (pkg.tag ?? "")) patch.tag = tagTrim || null;
        if (
          JSON.stringify(items) !== JSON.stringify(toItems(toRows(pkg.items)))
        )
          patch.items = items;

        if (Object.keys(patch).length === 0) {
          notify.error("Belum ada yang diubah");
          return;
        }
        await updatePackage(patch);
        notify.success("Perubahan disimpan");
      }
      onClose();
    } catch (err) {
      const info = toServerError(err);
      setServerError(info);
      notify.error(info.message);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Input
          name="package-name"
          label="Nama paket"
          placeholder="Paket Wisuda Silver"
          value={name}
          onChange={(e) => setName(e.target.value)}
          disabled={isPending}
        />
        <div className="flex flex-col gap-1">
          <Input
            type="number"
            name="package-price"
            label="Harga (rupiah)"
            placeholder="300000"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            disabled={isPending}
          />
          {priceNumber !== null && Number.isFinite(priceNumber) && (
            <p className="text-sm text-secondary/60">
              {formatRupiah(priceNumber)}
            </p>
          )}
        </div>
      </div>
      {isEdit && (
        <p className="-mt-2 text-sm text-secondary/60">
          Harga baru hanya berlaku untuk booking berikutnya. Booking lama tetap
          memakai harga saat dibuat.
        </p>
      )}

      <div className="flex flex-col gap-1">
        <Input
          name="package-tag"
          label="Tag (opsional, maks 30 karakter)"
          placeholder="Best Seller"
          value={tag}
          onChange={(e) => setTag(e.target.value)}
          disabled={isPending}
        />
        <p className="text-sm text-secondary/60">
          Cuma satu paket yang boleh bertag. Kosongkan untuk tanpa tag.
        </p>
        {tagTrim && tagHolder && (
          <div className="rounded-xl bg-accent/10 p-3 text-sm text-secondary">
            Tag akan dipindah dari paket{" "}
            <span className="font-medium">{tagHolder.name}</span> (tag &quot;
            {tagHolder.tag}&quot;). Paket itu jadi tanpa tag.
          </div>
        )}
      </div>

      <CheckRow
        checked={isActive}
        onChange={(e) => setIsActive(e.target.checked)}
        disabled={isPending}
      >
        Aktif (bisa dipilih di booking baru)
      </CheckRow>

      <div className="flex flex-col gap-1">
        <CheckRow
          checked={showPublic}
          onChange={(e) => setShowPublic(e.target.checked)}
          disabled={isPending}
        >
          Tampil di publik (form booking dan company profile)
        </CheckRow>
        <p className="text-sm text-secondary/60">
          Paket tampil ke klien kalau aktif dan tampil di publik. Matikan untuk
          paket internal: tetap bisa dipakai di booking biasa, tapi tidak muncul
          di form publik. Kalau semua paket publik disembunyikan, form booking
          publik mati sementara.
        </p>
      </div>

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

      {problems.length > 0 && (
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

      <div className="flex gap-2 pt-2">
        <Button
          type="button"
          label={
            isPending
              ? "Menyimpan..."
              : isEdit
                ? "Simpan perubahan"
                : "Simpan paket"
          }
          disabled={isPending}
          onClick={handleSubmit}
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
