"use client";

import { twMerge } from "tailwind-merge";

/*
  Membungkus tabel supaya satu baris penuh bisa diklik.

  <ClickableRows rows={rows} onRowClick={(row) => router.push(`/booking/${row.id}`)}>
    <DataTable columns={columns} data={rows} rowKey={(r) => r.id} />
  </ClickableRows>

  `rows` harus array yang sama (urutan sama) dengan `data` di DataTable.
*/
export default function ClickableRows({
  rows,
  onRowClick,
  className = "",
  children,
}) {
  const handleClick = (e) => {
    // Link, tombol, dan input di dalam baris dibiarkan bekerja sendiri
    if (e.target.closest("a, button, input, select, textarea, label")) return;

    // Jangan pindah halaman kalau user sedang memblok teks
    if (window.getSelection()?.toString()) return;

    const tr = e.target.closest("tbody tr");
    if (!tr) return;

    const index = Array.prototype.indexOf.call(tr.parentElement.children, tr);
    const row = rows[index];
    if (row) onRowClick?.(row);
  };

  return (
    <div
      onClick={handleClick}
      className={twMerge(
        "[&_tbody_tr]:cursor-pointer [&_tbody_tr:hover]:bg-secondary/5",
        className,
      )}
    >
      {children}
    </div>
  );
}
