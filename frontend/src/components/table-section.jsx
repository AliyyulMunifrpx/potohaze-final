"use client";

import { useEffect, useRef, useState } from "react";
import { twMerge } from "tailwind-merge";
import { IoSearch } from "react-icons/io5";
import { IoIosArrowBack, IoIosArrowForward } from "react-icons/io";
import Input from "./input-field.jsx"; // sesuaikan path

const CONTROL =
  "rounded-full bg-surface px-3 py-2 text-secondary outline-none transition-colors focus:ring-1 focus:ring-accent disabled:opacity-50";

/* ------------------------------- Filter ------------------------------- */

// filter: { type: "select" | "date", name, value, onChange(value),
//           label, placeholder, options: [{ value, label }], min, max }
function FilterControl({ filter }) {
  const {
    type = "select",
    name,
    value,
    onChange,
    label,
    placeholder,
    options = [],
    min,
    max,
  } = filter;

  if (type === "date") {
    return (
      <label className="flex items-center gap-2 text-sm text-secondary/70">
        <span className="whitespace-nowrap">{label}</span>
        <input
          type="date"
          name={name}
          value={value}
          min={min || undefined}
          max={max || undefined}
          onChange={(e) => onChange(e.target.value)}
          className={CONTROL}
        />
      </label>
    );
  }

  return (
    <select
      name={name}
      value={value}
      aria-label={label ?? placeholder}
      onChange={(e) => onChange(e.target.value)}
      className={CONTROL}
    >
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

/* ------------------------------- Tombol aksi ------------------------------- */

// action: { label, onClick, disabled }, mis. tombol "Hari ini"
function ActionButton({ action }) {
  return (
    <button
      type="button"
      onClick={action.onClick}
      disabled={action.disabled}
      className={`${CONTROL} whitespace-nowrap enabled:cursor-pointer enabled:hover:bg-secondary/10 disabled:cursor-not-allowed`}
    >
      {action.label}
    </button>
  );
}

/* ------------------------------- Pencarian ------------------------------- */

// Teks diketik di state lokal, baru dikirim ke induk setelah berhenti
// mengetik selama `delay` ms, supaya tidak request di tiap ketikan.
function SearchBox({ value = "", onChange, placeholder, delay = 400 }) {
  const [text, setText] = useState(value);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  });

  useEffect(() => {
    const clean = text.trim();
    if (clean === value) return;

    const timer = setTimeout(() => onChangeRef.current?.(clean), delay);
    return () => clearTimeout(timer);
  }, [text, value, delay]);

  return (
    <Input
      type="text"
      name="search"
      maxLength={100}
      placeholder={placeholder}
      className="w-full h-full rounded-full bg-surface border-none"
      Icon={IoSearch}
      value={text}
      onChange={(e) => setText(e.target.value)}
    />
  );
}

/* ------------------------------- Pager ------------------------------- */

// Tombol panah kiri / kanan dengan label di tengah.
// Dipakai oleh halaman angka (1 / 3) maupun navigasi lain (mis. nama bulan).
function Pager({ label, onPrev, onNext, prevDisabled, nextDisabled }) {
  const buttonClass =
    "rounded-full bg-surface p-2 enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-label="Sebelumnya"
        disabled={prevDisabled}
        onClick={onPrev}
        className={buttonClass}
      >
        <IoIosArrowBack className="text-2xl text-secondary" />
      </button>
      <p className="whitespace-nowrap text-secondary">{label}</p>
      <button
        type="button"
        aria-label="Berikutnya"
        disabled={nextDisabled}
        onClick={onNext}
        className={buttonClass}
      >
        <IoIosArrowForward className="text-2xl text-secondary" />
      </button>
    </div>
  );
}

function Pagination({ page, totalPages, onPageChange }) {
  const last = Math.max(totalPages || 1, 1);

  return (
    <Pager
      label={`${page} / ${last}`}
      onPrev={() => onPageChange(page - 1)}
      onNext={() => onPageChange(page + 1)}
      prevDisabled={page <= 1}
      nextDisabled={page >= last}
    />
  );
}

/* ------------------------------- Komponen ------------------------------- */

/*
  <TableSection
    filters={[{ type: "select", name: "status", value, onChange, placeholder: "Semua Status", options }]}
    actions={[{ label: "Hari ini", onClick, disabled }]}        // tombol di deretan filter
    search={{ value, onChange, placeholder: "cari nama ..." }}   // onChange dipanggil setelah debounce
    page={1} totalPages={3} onPageChange={setPage}               // pagination halaman angka
    pager={{ label: "Desember 2026", onPrev, onNext }}           // atau navigasi lain (menggantikan pagination)
  >
    <DataTable ... />
  </TableSection>
*/
export default function TableSection({
  filters = [],
  actions = [],
  search,
  page = 1,
  totalPages = 1,
  onPageChange,
  pager,
  className = "",
  children,
}) {
  return (
    <div
      className={twMerge(
        "flex w-full flex-1 flex-col gap-2 rounded-md bg-primary p-2",
        className,
      )}
    >
      <div className="flex w-full flex-wrap items-center gap-3">
        {(filters.length > 0 || actions.length > 0) && (
          <div className="flex flex-wrap items-center gap-3">
            {filters.map((filter) => (
              <FilterControl key={filter.name} filter={filter} />
            ))}
            {actions.map((action) => (
              <ActionButton key={action.label} action={action} />
            ))}
          </div>
        )}

        {search && (
          <div className="min-w-48 flex-1">
            <SearchBox {...search} />
          </div>
        )}

        {(pager || onPageChange) && (
          <div className="ml-auto">
            {pager ? (
              <Pager {...pager} />
            ) : (
              <Pagination
                page={page}
                totalPages={totalPages}
                onPageChange={onPageChange}
              />
            )}
          </div>
        )}
      </div>

      {children}
    </div>
  );
}
