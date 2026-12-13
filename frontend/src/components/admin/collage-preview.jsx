"use client";

import { useEffect, useRef, useState } from "react";
import {
  drawCollage,
  loadDecorations,
  loadImage,
  prepareFonts,
} from "./collage-render.js";

// Konstanta di luar komponen: `photos = []` sebagai default akan membuat array baru tiap render,
// dan itu membuat effect pemuat foto berjalan terus tanpa henti.
const NO_PHOTOS = [];

/**
 * Pratinjau kolase untuk SATU template.
 *
 * props:
 *  - template : { fields, layout } (satu objek dari API / JSON)
 *  - photos   : array URL foto (mis. dari URL.createObjectURL); dimuat oleh komponen ini
 *  - images   : alternatif `photos`: foto yang SUDAH dimuat pemanggil (HTMLImageElement / canvas).
 *               Dipakai kalau banyak pratinjau berbagi foto yang sama (daftar template), supaya foto
 *               tidak dimuat ulang di tiap kartu. Kalau diisi, `photos` diabaikan. Identitas array harus
 *               stabil (useMemo), kalau tidak, pratinjau digambar ulang tiap render.
 *  - values   : { [key]: nilai } dari form
 *  - width    : lebar piksel canvas pratinjau (tampilan tetap 100% lebar parent lewat CSS)
 *  - useSamples: kalau user belum punya foto, slot diisi foto contoh template (photo.sample_url)
 */
export default function CollagePreview({
  template,
  photos = NO_PHOTOS,
  images: preloaded,
  values,
  width = 600,
  className = "",
  useSamples = true,
}) {
  const canvasRef = useRef(null);
  const [loaded, setLoaded] = useState(NO_PHOTOS);
  const [decorations, setDecorations] = useState(() => new Map());

  // 1) muat foto jadi HTMLImageElement tiap daftar foto berubah (dilewati kalau pemanggil sudah memuatnya)
  useEffect(() => {
    if (preloaded) return undefined;
    let cancelled = false;
    Promise.all(photos.map((src) => loadImage(src).catch(() => null))).then(
      (imgs) => {
        if (!cancelled) setLoaded(imgs.filter(Boolean));
      },
    );
    return () => {
      cancelled = true;
    };
  }, [photos, preloaded]);

  const images = preloaded ?? loaded;
  // 2) muat gambar dekorasi dan foto contoh, hanya kalau daftar URL-nya berubah
  const assetKey = JSON.stringify(
    template.layout.elements
      .filter((el) => el.type === "image" || (el.type === "photo" && el.sample))
      .map((el) => [el.asset, el.url, el.sample, el.sample_url]),
  );

  useEffect(() => {
    let cancelled = false;
    loadDecorations(template).then((map) => {
      if (!cancelled) setDecorations(map);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assetKey]);
  // 2) muat gambar dekorasi (elemen type "image") dan foto contoh slot tiap template berubah
  useEffect(() => {
    let cancelled = false;
    loadDecorations(template).then((map) => {
      if (!cancelled) setDecorations(map);
    });
    return () => {
      cancelled = true;
    };
  }, [template]);

  // 3) gambar ulang tiap template / foto / dekorasi / nilai form berubah
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await prepareFonts(template, values);
      if (cancelled || !canvasRef.current) return;
      drawCollage(
        canvasRef.current,
        template,
        images,
        values,
        width,
        decorations,
        { useSamples },
      );
    })();
    return () => {
      cancelled = true;
    };
  }, [template, images, decorations, values, width, useSamples]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ width: "100%", height: "auto", display: "block" }}
    />
  );
}
