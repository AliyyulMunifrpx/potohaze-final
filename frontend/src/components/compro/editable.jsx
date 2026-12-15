"use client";

// Taruh sebagai components/compro/editable.jsx
//
// Penanda "bagian ini bisa diedit langsung" untuk template compro. Di halaman PUBLIK komponen-komponen ini
// tidak menambah apa-apa (hanya merender isinya, kosong = tidak tampil). Di EDITOR VISUAL (dibungkus
// <ComproEditProvider>) tiap bagian mendapat tombol pensil, bagian yang kosong tetap tampil sebagai kotak
// pengisi, dan klik membuka panel edit isian yang bersangkutan.
//
// Alamat isian (path), string pendek:  "hero.title"            -> sections.hero.title
//                                      "gallery.items"         -> daftar (list) lengkap
//                                      "gallery.items.2.caption" -> satu isian di item ke-3
//                                      "contact"               -> SATU SECTION utuh (semua isiannya)
//                                      "theme.logo" / "theme"  -> isian tema / semua isian tema
//
// Pakai di template (komponen server pun boleh, komponen-komponen ini yang client):
//   <EText as="h1" path="hero.title" value={hero.title} label="Judul" className="..." />
//   <EImage path="hero.cover" value={hero.cover} assets={assets} label="Foto sampul" className="..." />
//   <ESection show={items.length > 0}> ... <EBlock path="gallery.items" label="Galeri" empty={!items.length}> ... </EBlock>
//   <ELocked label="..."> bagian yang tidak diedit di sini (paket, form booking) </ELocked>

import { createContext, useContext, useMemo } from "react";
import { IoPencil } from "react-icons/io5";
import { twMerge } from "tailwind-merge";

const EditContext = createContext(null);

export const useComproEditing = () => useContext(EditContext) !== null;

/** onEdit(path: (string|number)[]) dipanggil saat pensil / elemen diklik. activeKey = path yang sedang dibuka. */
export function ComproEditProvider({ onEdit, activeKey = null, children }) {
  const value = useMemo(() => ({ onEdit, activeKey }), [onEdit, activeKey]);
  return <EditContext.Provider value={value}>{children}</EditContext.Provider>;
}

/** "hero.title" -> ["sections","hero","title"]; "theme.logo" -> ["theme","logo"]; array dipakai apa adanya. */
export function toPath(path) {
  if (Array.isArray(path)) return path;
  const parts = String(path)
    .split(".")
    .map((p) => (/^\d+$/.test(p) ? Number(p) : p));
  return parts[0] === "theme" || parts[0] === "sections"
    ? parts
    : ["sections", ...parts];
}

const outline = (active) =>
  active
    ? "outline outline-2 outline-offset-4 outline-sky-500"
    : "outline outline-2 outline-offset-4 outline-transparent hover:outline-sky-400/70";

function Pencil({ label, text, onClick, className }) {
  return (
    <button
      type="button"
      aria-label={`Edit ${label}`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onClick();
      }}
      className={twMerge(
        "absolute z-10 flex items-center justify-center gap-1 rounded-full bg-neutral-900 text-xs text-white shadow-md hover:scale-105",
        text ? "right-2 top-2 px-3 py-1" : "-right-2 -top-2 size-7",
        className,
      )}
    >
      <IoPencil aria-hidden="true" />
      {text}
    </button>
  );
}

/** Teks satu isian. Kosong: tidak tampil di publik, jadi kotak pengisi di editor. */
export function EText({
  path,
  value,
  as: Tag = "span",
  label,
  placeholder,
  className,
  style,
  ...rest
}) {
  const ctx = useContext(EditContext);
  const text = typeof value === "string" ? value.trim() : "";

  if (!ctx) {
    return text ? (
      <Tag className={className} style={style} {...rest}>
        {text}
      </Tag>
    ) : null;
  }

  const p = toPath(path);
  const open = () => ctx.onEdit(p);
  return (
    <Tag
      {...rest}
      style={style}
      onClick={(e) => {
        e.stopPropagation();
        open();
      }}
      className={twMerge(
        className,
        "relative cursor-pointer",
        outline(ctx.activeKey === p.join(".")),
      )}
    >
      {text || (
        <span className="italic opacity-40">
          {placeholder ?? `Isi ${label ?? "teks"}`}
        </span>
      )}
      <Pencil label={label ?? p.join(".")} onClick={open} />
    </Tag>
  );
}

/**
 * Foto satu isian (nilainya id foto). `assets` = peta { idFoto: url }.
 * className = kelas <img>; wrapperClassName = kelas pembungkus yang hanya ada di editor (mis. "self-start"
 * kalau <img>-nya self-start di publik); emptyClassName = tambahan ukuran kotak pengisi.
 */
export function EImage({
  path,
  value,
  assets = {},
  alt = "",
  label,
  placeholder,
  className,
  wrapperClassName,
  emptyClassName = "min-h-12 min-w-28",
  ...rest
}) {
  const ctx = useContext(EditContext);
  const url = value ? assets[value] : null;

  if (!ctx)
    return url ? (
      <img src={url} alt={alt} className={className} {...rest} />
    ) : null;

  const p = toPath(path);
  const open = () => ctx.onEdit(p);
  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        open();
      }}
      className={twMerge(
        "relative cursor-pointer",
        wrapperClassName,
        outline(ctx.activeKey === p.join(".")),
      )}
    >
      {url ? (
        <img src={url} alt={alt} className={className} {...rest} />
      ) : (
        <div
          className={twMerge(
            "grid place-items-center rounded-xl border-2 border-dashed border-neutral-300 bg-neutral-50 text-sm text-neutral-400",
            className,
            emptyClassName,
          )}
        >
          {placeholder ?? "+ Tambah foto"}
        </div>
      )}
      <Pencil label={label ?? p.join(".")} onClick={open} />
    </div>
  );
}

/**
 * Satu blok yang diedit sebagai satu kesatuan: daftar (galeri, layanan) atau satu section (kontak).
 * `empty` = isinya kosong: di editor tampil kotak pengisi `emptyText`; di publik tidak ada apa-apa.
 */
export function EBlock({
  path,
  label,
  empty = false,
  emptyText,
  className,
  children,
}) {
  const ctx = useContext(EditContext);
  if (!ctx) return children;

  const p = toPath(path);
  const open = () => ctx.onEdit(p);
  return (
    <div
      className={twMerge(
        "relative",
        className,
        outline(ctx.activeKey === p.join(".")),
      )}
    >
      {empty ? (
        <button
          type="button"
          onClick={open}
          className="w-full rounded-xl border-2 border-dashed border-neutral-300 bg-neutral-50 p-6 text-center text-sm text-neutral-400"
        >
          {emptyText ?? `Belum ada ${label}. Klik untuk mengisi.`}
        </button>
      ) : (
        children
      )}
      <Pencil label={label} text={label} onClick={open} />
    </div>
  );
}

/** Pembungkus bagian: di publik hanya tampil kalau `show`; di editor selalu tampil supaya bisa diisi. */
export function ESection({ show = true, children }) {
  const ctx = useContext(EditContext);
  if (!show && !ctx) return null;
  return children;
}

/** Bagian yang diatur dari tempat lain (paket, form booking): di editor tampil apa adanya tapi tidak bisa diklik. */
export function ELocked({ label, children }) {
  const ctx = useContext(EditContext);
  if (!ctx) return children;
  return (
    <div className="relative">
      <div
        ref={(el) => el?.setAttribute("inert", "")}
        className="pointer-events-none select-none opacity-90"
      >
        {children}
      </div>
      <p className="mt-2 rounded-xl bg-neutral-900/90 px-3 py-2 text-center text-xs text-white">
        {label}
      </p>
    </div>
  );
}
