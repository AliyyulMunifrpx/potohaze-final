"use client";

import { useEffect, useRef } from "react";
import { useAnimation } from "./animation-providers.jsx";

const PANJANG_LEBIH = 90; // makin besar, rantai makin kendor
const JARAK = 17; // jarak antar mata rantai (px)
const PANJANG_MATA = 25;
const LEBAR_MATA = 14;

// titik-titik sepanjang kurva bezier, plus panjangnya
function sampel(p0, p1, p2, p3) {
  const titik = [{ ...p0, s: 0 }];
  for (let i = 1; i <= 60; i++) {
    const t = i / 60;
    const u = 1 - t;
    const hitung = (k) =>
      u * u * u * p0[k] +
      3 * u * u * t * p1[k] +
      3 * u * t * t * p2[k] +
      t * t * t * p3[k];
    const x = hitung("x");
    const y = hitung("y");
    const lalu = titik[i - 1];
    titik.push({ x, y, s: lalu.s + Math.hypot(x - lalu.x, y - lalu.y) });
  }
  return titik;
}

// susun mata rantai di sepanjang satu kurva
function buatRantai(titik) {
  const total = titik[titik.length - 1].s;
  // jumlahnya ganjil, biar dua ujungnya mata yang menghadap depan
  const jumlah = 2 * Math.round((total / JARAK - 1) / 2) + 1;
  const langkah = total / jumlah;
  let depan = "";
  let samping = "";
  let j = 1;

  for (let i = 0; i < jumlah; i++) {
    const s = (i + 0.5) * langkah;
    while (j < titik.length - 1 && titik[j].s < s) j++;
    const a = titik[j - 1];
    const b = titik[j];
    const panjang = b.s - a.s || 1;
    const t = (s - a.s) / panjang;
    // arah rantai di titik ini
    const ux = (b.x - a.x) / panjang;
    const uy = (b.y - a.y) / panjang;
    const cx = a.x + (b.x - a.x) * t;
    const cy = a.y + (b.y - a.y) * t;
    const P = (maju, geser) =>
      `${(cx + ux * maju - uy * geser).toFixed(1)} ${(cy + uy * maju + ux * geser).toFixed(1)}`;

    if (i % 2 === 0) {
      const r = LEBAR_MATA / 2;
      const m = PANJANG_MATA / 2 - r;
      depan += `M${P(-m, -r)}L${P(m, -r)}A${r} ${r} 0 0 1 ${P(m, r)}L${P(-m, r)}A${r} ${r} 0 0 1 ${P(-m, -r)}Z`;
    } else {
      const m = PANJANG_MATA / 2 - 2;
      samping += `M${P(-m, 0)}L${P(m, 0)}`;
    }
  }

  return { depan, samping };
}

export default function TaliParallax() {
  const svgRef = useRef(null);
  const depanRef = useRef(null);
  const sampingRef = useRef(null);
  const pinRefs = useRef([]);
  const { enabled } = useAnimation();

  useEffect(() => {
    const svg = svgRef.current;
    const section = svg.closest("section");
    const cards = [...section.querySelectorAll("[data-card]")];
    const layers = [...section.querySelectorAll("[data-speed]")];
    const grid = section.parentElement.querySelector(
      ':scope > [aria-hidden="true"]',
    );
    let frame = null;
    // rantai dan parallax card cuma di layar lebar (sama kayak lg)
    const lebar = window.matchMedia("(min-width: 1024px)");

    const update = () => {
      frame = null;

      // HP dan tablet: balikin posisi asli, ga usah gambar apa-apa
      if (!lebar.matches) {
        layers.forEach((el) => (el.style.transform = ""));
        if (grid) grid.style.transform = "";
        return;
      }

      // 1. geser dulu tiap lapisan (0 = pas section ada di tengah layar)
      if (enabled) {
        const rect = section.getBoundingClientRect();
        const jarak = window.innerHeight / 2 - (rect.top + rect.height / 2);
        const y = Math.max(
          -window.innerHeight,
          Math.min(jarak, window.innerHeight),
        );
        layers.forEach((el) => {
          el.style.transform = `translate3d(0, ${y * Number(el.dataset.speed)}px, 0)`;
        });
        if (grid) grid.style.transform = `translate3d(0, ${y * 0.3}px, 0)`;
      }

      // 2. baru gambar tali ke posisi card yang sekarang
      const asal = svg.getBoundingClientRect();
      const titik = cards.map((card) => {
        const r = card.getBoundingClientRect();
        return {
          x: r.left + r.width / 2 - asal.left,
          y: r.top + 20 - asal.top,
        };
      });

      let depan = "";
      let samping = "";
      for (let i = 1; i < titik.length; i++) {
        const a = titik[i - 1];
        const b = titik[i];
        // makin beda tinggi, rantai makin ketarik (kendornya berkurang)
        const kendor = Math.max(20, PANJANG_LEBIH - Math.abs(a.y - b.y) * 0.3);
        const bawah = Math.max(a.y, b.y) + kendor;
        const rantai = buatRantai(
          sampel(
            a,
            { x: a.x + (b.x - a.x) * 0.25, y: bawah },
            { x: a.x + (b.x - a.x) * 0.75, y: bawah },
            b,
          ),
        );
        depan += rantai.depan;
        samping += rantai.samping;
      }
      depanRef.current.setAttribute("d", depan);
      sampingRef.current.setAttribute("d", samping);

      titik.forEach((t, i) => {
        pinRefs.current[i]?.setAttribute("cx", t.x);
        pinRefs.current[i]?.setAttribute("cy", t.y);
      });
    };

    const jadwalkan = () => {
      if (frame === null) frame = requestAnimationFrame(update);
    };

    const resize = new ResizeObserver(jadwalkan);
    resize.observe(section);
    window.addEventListener("scroll", jadwalkan, { passive: true });
    jadwalkan();

    return () => {
      resize.disconnect();
      window.removeEventListener("scroll", jadwalkan);
      cancelAnimationFrame(frame);
      layers.forEach((el) => (el.style.transform = ""));
      if (grid) grid.style.transform = "";
    };
  }, [enabled]);

  return (
    <svg
      ref={svgRef}
      aria-hidden="true"
      className="pointer-events-none hidden lg:block absolute inset-0 z-30 h-full w-full overflow-visible text-accent"
      fill="none"
    >
      {/* mata rantai menghadap depan */}
      <path ref={depanRef} stroke="currentColor" strokeWidth="3.5" />
      {/* mata menyamping, ditumpuk di atas biar kesannya saling kait */}
      <path
        ref={sampingRef}
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
      />
      {[0, 1, 2].map((i) => (
        <circle
          key={i}
          ref={(el) => (pinRefs.current[i] = el)}
          r="7"
          fill="currentColor"
        />
      ))}
    </svg>
  );
}
