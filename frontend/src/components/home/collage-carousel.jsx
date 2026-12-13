"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

// isi src kalau asetnya udah ada, mis. "/assets/home/kolase-1.webp"
const PHOTOS = [
  { src: "/assets/home/collage/1.webp", alt: "Template kolase 1" },
  { src: "/assets/home/collage/2.webp", alt: "Template kolase 2" },
  { src: "/assets/home/collage/3.webp", alt: "Template kolase 3" },
  { src: "/assets/home/collage/4.webp", alt: "Template kolase 4" },
  { src: "/assets/home/collage/5.webp", alt: "Template kolase 5" },
  { src: "/assets/home/collage/6.webp", alt: "Template kolase 6" },
];

export default function CollageCarousel({
  photos = PHOTOS,
  speed = 40, // geser santai (px/detik)
  scrollPower = 8, // seberapa kencang reaksi ke scroll
  maxBoost = 1200, // batas tambahan kecepatan (px/detik)
}) {
  const wrapRef = useRef(null);
  const trackRef = useRef(null);
  const setRef = useRef(null);
  const [copies, setCopies] = useState(2);

  // gandakan deretan foto secukupnya biar layar selalu penuh
  useEffect(() => {
    const resize = new ResizeObserver(() => {
      const setWidth = setRef.current.offsetWidth;
      if (setWidth) {
        setCopies(Math.ceil(wrapRef.current.offsetWidth / setWidth) + 1);
      }
    });
    resize.observe(wrapRef.current);
    resize.observe(setRef.current);
    return () => resize.disconnect();
  }, [photos]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let offset = 0;
    let direction = 1; // 1 = kanan, -1 = kiri
    let boost = 0;
    let lastY = window.scrollY;
    let lastTime = null;
    let frame = null;

    const tick = (time) => {
      const dt =
        lastTime === null ? 0 : Math.min((time - lastTime) / 1000, 0.05);
      lastTime = time;

      const width = setRef.current.offsetWidth;
      if (width) {
        boost *= Math.exp(-3 * dt);
        offset = (offset + (direction * speed + boost) * dt) % width;
        if (offset < 0) offset += width;
        trackRef.current.style.transform = `translate3d(${offset - width}px, 0, 0)`;
      }

      frame = requestAnimationFrame(tick);
    };

    const onScroll = () => {
      const delta = window.scrollY - lastY;
      lastY = window.scrollY;
      if (delta === 0 || frame === null) return;

      direction = Math.sign(delta);
      boost = Math.max(
        -maxBoost,
        Math.min(maxBoost, boost + delta * scrollPower),
      );
    };

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && frame === null) {
        lastTime = null;
        frame = requestAnimationFrame(tick);
      } else if (!entry.isIntersecting && frame !== null) {
        cancelAnimationFrame(frame);
        frame = null;
        boost = 0;
      }
    });

    observer.observe(wrapRef.current);
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [speed, scrollPower, maxBoost]);

  return (
    <div ref={wrapRef} className="w-full h-full overflow-hidden">
      <div ref={trackRef} className="flex h-full w-max will-change-transform">
        {Array.from({ length: copies }, (_, copy) => (
          <div
            key={copy}
            ref={copy === 0 ? setRef : undefined}
            aria-hidden={copy > 0}
            className="flex h-full shrink-0"
          >
            {photos.map((photo, i) => (
              // jarak antar foto pakai pr-4 biar sambungan loop-nya rapi
              <div key={i} className="h-full shrink-0 pr-4">
                <div className="relative h-full aspect-[4/5] overflow-hidden rounded-none bg-surface">
                  {photo.src ? (
                    <Image
                      src={photo.src}
                      alt={photo.alt}
                      fill
                      sizes="40dvh"
                      className="object-cover"
                      draggable={false}
                    />
                  ) : (
                    <span className="absolute inset-0 grid place-items-center text-4xl font-bold text-secondary">
                      {i + 1}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
