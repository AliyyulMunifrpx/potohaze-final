"use client";

import { useState } from "react";
// Sesuaikan path import dengan lokasi drive-api.js di project lo
import { thumbSrc, thumbnailUrl } from "./drive-api";

// Thumbnail foto Drive: coba thumbnailLink resmi dulu, lalu URL lama sebagai cadangan.
// Kalau dua-duanya gagal, tampilkan tombol untuk mencoba lagi.
export default function DriveThumb({ file, width = 300 }) {
  const sources = [
    thumbSrc(file, width), // thumbnailLink resmi (langsung ke lh3)
    thumbnailUrl(file.id, width), // URL lama, hanya kalau yang pertama gagal
  ];
  const [i, setI] = useState(0);
  const [tries, setTries] = useState(0);

  if (i >= sources.length) {
    return (
      <span
        role="button"
        tabIndex={0}
        onClick={(e) => {
          e.stopPropagation(); // jangan ikut memilih foto
          setI(0);
          setTries((t) => t + 1);
        }}
        className="flex size-full cursor-pointer items-center justify-center bg-secondary/10 p-2 text-center text-xs text-secondary/60"
      >
        Gagal dimuat. Ketuk untuk coba lagi
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element -- gambar dari Google Drive
    <img
      key={`${i}-${tries}`}
      referrerPolicy="no-referrer"
      src={sources[i]}
      alt=""
      loading="lazy"
      onError={() => setI((n) => n + 1)}
      className="size-full object-cover"
    />
  );
}
