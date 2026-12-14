"use client";

// Taruh sebagai components/admin/help-blocks-editor.jsx
// Editor daftar blok halaman bantuan: tambah / geser / hapus blok, satu form kecil per tipe.
// Semua tombol type="button" dan tanpa <form>, jadi Enter tidak mengirim apa pun.
//
// props: rows, setRows (setter state: dipakai dengan fungsi), disabled

import { useState } from "react";
import { IoChevronDown, IoChevronUp, IoClose } from "react-icons/io5";
import Button from "../../button.jsx";
import Input from "../../input-field.jsx";
import HelpAssetUploader from "./asset-uploader.jsx";
import {
  BLOCK_TYPES,
  LIMITS,
  TONES,
  blockLabel,
  newBlock,
} from "./blocks-model.js";
import { useAdminHelpAssets } from "../../../features/admin/help/hooks.js";

const controlClass =
  "w-full rounded-xl border border-secondary/50 bg-transparent p-2 text-secondary outline-none focus:border-2 focus:border-secondary disabled:opacity-50";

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

function TextArea({ label, value, onChange, disabled, rows = 4, max }) {
  return (
    <label className="flex flex-col gap-1 text-secondary">
      {label}
      <textarea
        value={value}
        rows={rows}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={controlClass}
      />
      {max && (
        <span
          className={`text-xs ${value.trim().length > max ? "text-destructive" : "text-secondary/50"}`}
        >
          {value.trim().length}/{max}
        </span>
      )}
    </label>
  );
}

function SelectField({ label, value, onChange, disabled, options }) {
  return (
    <label className="flex flex-col gap-1 text-secondary">
      {label}
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className={controlClass}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

// ---- gambar: pilih dari perpustakaan atau unggah baru ----
function ImageBlock({ row, patch, disabled }) {
  const [open, setOpen] = useState(!row.asset);
  const { data, isLoading } = useAdminHelpAssets(open);
  const assets = data?.data ?? [];

  const pick = (asset) => {
    patch({ asset: asset.id, url: asset.url });
    setOpen(false);
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <div className="flex h-24 w-32 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-secondary/5">
          {row.url ? (
            <img
              src={row.url}
              alt=""
              className="h-full w-full object-contain"
            />
          ) : (
            <span className="p-2 text-center text-xs text-secondary/40">
              {row.asset ? "Gambar tidak ditemukan" : "Belum ada gambar"}
            </span>
          )}
        </div>
        <div className="max-w-[180px] flex-1">
          <Button
            type="button"
            secondary
            label={open ? "Tutup" : row.asset ? "Ganti gambar" : "Pilih gambar"}
            disabled={disabled}
            onClick={() => setOpen((o) => !o)}
          />
        </div>
      </div>

      {open && (
        <div className="flex flex-col gap-3 rounded-xl bg-primary p-3">
          <HelpAssetUploader disabled={disabled} onUploaded={pick} />
          {isLoading ? (
            <div className="h-20 animate-pulse rounded-xl bg-secondary/10" />
          ) : assets.length === 0 ? (
            <p className="text-sm text-secondary/60">
              Perpustakaan masih kosong. Unggah gambar pertama.
            </p>
          ) : (
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {assets.map((a) => (
                <li key={a.id}>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => pick(a)}
                    title={a.name}
                    className={`flex w-full flex-col gap-1 rounded-xl border-2 p-1 text-left ${
                      a.id === row.asset
                        ? "border-accent"
                        : "border-transparent"
                    }`}
                  >
                    <img
                      src={a.url}
                      alt=""
                      className="aspect-video w-full rounded-lg bg-secondary/5 object-contain"
                    />
                    <span className="truncate text-xs text-secondary/70">
                      {a.name}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <Input
        name={`help-b-${row.uid}-caption`}
        label={`Keterangan (opsional, maks ${LIMITS.caption})`}
        value={row.caption}
        onChange={(e) => patch({ caption: e.target.value })}
        disabled={disabled}
      />
      <Input
        name={`help-b-${row.uid}-alt`}
        label={`Teks alternatif untuk pembaca layar (opsional, maks ${LIMITS.alt})`}
        value={row.alt}
        onChange={(e) => patch({ alt: e.target.value })}
        disabled={disabled}
      />
    </div>
  );
}

// ---- daftar: poin / langkah bernomor ----
function ListBlock({ row, patch, disabled }) {
  const setItems = (fn) => patch({ items: fn(row.items) });
  const move = (i, dir) =>
    setItems((items) => {
      const next = [...items];
      [next[i], next[i + dir]] = [next[i + dir], next[i]];
      return next;
    });

  return (
    <div className="flex flex-col gap-2">
      <CheckRow
        checked={row.ordered}
        onChange={(e) => patch({ ordered: e.target.checked })}
        disabled={disabled}
      >
        Bernomor (langkah-langkah)
      </CheckRow>
      {row.items.map((item, i) => (
        <div key={item.uid} className="flex items-end gap-1">
          <div className="min-w-0 flex-1">
            <Input
              name={`help-b-${row.uid}-item-${item.uid}`}
              label={`${row.ordered ? "Langkah" : "Poin"} ${i + 1}`}
              value={item.text}
              onChange={(e) =>
                setItems((items) =>
                  items.map((x) =>
                    x.uid === item.uid ? { ...x, text: e.target.value } : x,
                  ),
                )
              }
              disabled={disabled}
            />
          </div>
          <IconButton
            label="Naikkan"
            disabled={disabled || i === 0}
            onClick={() => move(i, -1)}
          >
            <IoChevronUp />
          </IconButton>
          <IconButton
            label="Turunkan"
            disabled={disabled || i === row.items.length - 1}
            onClick={() => move(i, 1)}
          >
            <IoChevronDown />
          </IconButton>
          <IconButton
            label="Hapus poin"
            danger
            disabled={disabled || row.items.length <= 1}
            onClick={() =>
              setItems((items) => items.filter((x) => x.uid !== item.uid))
            }
          >
            <IoClose />
          </IconButton>
        </div>
      ))}
      <div className="max-w-[160px]">
        <Button
          type="button"
          secondary
          label="Tambah poin"
          disabled={disabled || row.items.length >= LIMITS.listItems}
          onClick={() =>
            setItems((items) => [
              ...items,
              { uid: Math.random().toString(36).slice(2, 10), text: "" },
            ])
          }
        />
      </div>
    </div>
  );
}

function BlockBody({ row, patch, disabled }) {
  switch (row.type) {
    case "heading":
      return (
        <div className="grid gap-3 md:grid-cols-[1fr_160px]">
          <Input
            name={`help-b-${row.uid}-text`}
            label={`Teks (maks ${LIMITS.heading})`}
            value={row.text}
            onChange={(e) => patch({ text: e.target.value })}
            disabled={disabled}
          />
          <SelectField
            label="Ukuran"
            value={row.level}
            onChange={(v) => patch({ level: v })}
            disabled={disabled}
            options={[
              { value: "2", label: "Besar (level 2)" },
              { value: "3", label: "Kecil (level 3)" },
            ]}
          />
        </div>
      );
    case "paragraph":
      return (
        <TextArea
          label="Teks"
          value={row.text}
          onChange={(v) => patch({ text: v })}
          disabled={disabled}
          rows={4}
          max={LIMITS.paragraph}
        />
      );
    case "callout":
      return (
        <div className="grid gap-3 md:grid-cols-[1fr_180px]">
          <TextArea
            label="Teks"
            value={row.text}
            onChange={(v) => patch({ text: v })}
            disabled={disabled}
            rows={3}
            max={LIMITS.callout}
          />
          <SelectField
            label="Jenis"
            value={row.tone}
            onChange={(v) => patch({ tone: v })}
            disabled={disabled}
            options={TONES}
          />
        </div>
      );
    case "list":
      return <ListBlock row={row} patch={patch} disabled={disabled} />;
    case "image":
      return <ImageBlock row={row} patch={patch} disabled={disabled} />;
    default:
      return (
        <p className="text-sm text-destructive">
          Tipe blok tidak dikenal: {row.type}
        </p>
      );
  }
}

export default function HelpBlocksEditor({ rows, setRows, disabled = false }) {
  const patchRow = (uid, patch) =>
    setRows((prev) =>
      prev.map((r) => (r.uid === uid ? { ...r, ...patch } : r)),
    );
  const move = (i, dir) =>
    setRows((prev) => {
      const next = [...prev];
      [next[i], next[i + dir]] = [next[i + dir], next[i]];
      return next;
    });

  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-primary p-4">
      <div>
        <p className="text-xl font-semibold text-secondary">Isi bantuan</p>
        <p className="text-sm text-secondary/60">
          {rows.length}/{LIMITS.blocks} blok. Urutan di sini = urutan tampil.
          Teks polos, tanpa HTML atau markdown.
        </p>
      </div>

      {rows.map((row, i) => (
        <div
          key={row.uid}
          className="flex flex-col gap-3 rounded-xl bg-surface p-3"
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium text-secondary">
              Blok {i + 1} · {blockLabel(row.type)}
            </p>
            <div className="flex gap-1">
              <IconButton
                label="Naikkan blok"
                disabled={disabled || i === 0}
                onClick={() => move(i, -1)}
              >
                <IoChevronUp />
              </IconButton>
              <IconButton
                label="Turunkan blok"
                disabled={disabled || i === rows.length - 1}
                onClick={() => move(i, 1)}
              >
                <IoChevronDown />
              </IconButton>
              <IconButton
                label="Hapus blok"
                danger
                disabled={disabled}
                onClick={() =>
                  setRows((prev) => prev.filter((r) => r.uid !== row.uid))
                }
              >
                <IoClose />
              </IconButton>
            </div>
          </div>
          <BlockBody
            row={row}
            patch={(p) => patchRow(row.uid, p)}
            disabled={disabled}
          />
        </div>
      ))}

      <div className="flex flex-wrap gap-2">
        {BLOCK_TYPES.map((b) => (
          <div key={b.type} className="w-auto">
            <Button
              type="button"
              secondary
              label={`+ ${b.label}`}
              disabled={disabled || rows.length >= LIMITS.blocks}
              onClick={() => setRows((prev) => [...prev, newBlock(b.type)])}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
