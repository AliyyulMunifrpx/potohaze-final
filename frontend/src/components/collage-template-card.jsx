"use client";

// Taruh di components/collage/collage-template-card.jsx
// Card template yang dipakai bersama oleh halaman admin dan halaman user, supaya tampilannya sama.
// Isi yang berbeda dikirim lewat slot: media (gambar/pratinjau), overlay (tag/gembok di pojok gambar),
// meta (baris tambahan di bawah jumlah foto), dan actions (tombol).

import { RiVipCrownFill } from "react-icons/ri";

// subtitle: ganti baris di bawah nama (bawaan: jumlah foto + ada/tanpa teks, khusus kolase).
// actions: opsional; tanpa tombol, area tombol tidak ditampilkan.
export default function CollageTemplateCard({
  template,
  media,
  overlay,
  meta,
  actions,
  subtitle,
}) {
  const isPro = Boolean(template.pro_required);

  return (
    <li className="flex flex-col gap-4 rounded-xl bg-surface p-4">
      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-primary">
        {media}
        {overlay}
      </div>

      <div className="flex flex-col">
        <div className="flex items-center justify-between gap-2">
          <p className="min-w-0 truncate text-xl text-secondary">
            {template.name}
          </p>
          <RiVipCrownFill
            title={isPro ? "Khusus PRO" : "Gratis"}
            className={`shrink-0 text-xl ${isPro ? "text-accent" : "text-secondary"}`}
          />
        </div>
        <p className="text-sm text-secondary/70">
          {subtitle ??
            `${template.photo_count ?? "-"} foto · ${template.has_text ? "ada teks" : "tanpa teks"}`}
        </p>
        {meta}
      </div>

      {actions && <div className="mt-auto">{actions}</div>}
    </li>
  );
}
