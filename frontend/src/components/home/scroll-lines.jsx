"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useAnimation } from "./animation-providers.jsx";

// tiap garis = kurva bezier. x: 0 = kiri, 1 = kanan. y: 0 = atas halaman, 1 = bawah.
// [titik awal, pegangan 1, pegangan 2, ujung, pegangan 2, ujung, ...]
const JALUR = [
  // dari atas, keluar ke kiri
  [
    [0.66, -0.03],
    [0.68, 0.08],
    [0.55, 0.13],
    [0.38, 0.16],
    [0.05, 0.2],
    [-0.1, 0.23],
  ],
  // dari kanan, belok besar, balik ke kanan
  [
    [1.1, 0.14],
    [0.75, 0.24],
    [0.18, 0.32],
    [0.18, 0.47],
    [0.7, 0.63],
    [1.1, 0.68],
  ],
  // dari kiri, turun sampai bawah
  [
    [-0.1, 0.7],
    [0.25, 0.76],
    [0.68, 0.8],
    [0.7, 0.9],
    [0.66, 1],
    [0.64, 1.05],
  ],
  // pendek, dari kiri bawah
  [
    [-0.1, 0.91],
    [0.08, 0.93],
    [0.2, 0.96],
    [0.3, 1.05],
  ],
];

// lapisan garis dari yang paling lebar ke paling sempit, bikin tepinya lembut
const LAPISAN = [1.8, 1.55, 1.3, 1.1, 0.9, 0.7, 0.5, 0.3];

function buatGaris(jalur, width, height) {
  const p = jalur.map(([x, y]) => ({ x: x * width, y: y * height }));
  const kurva = [p.slice(0, 4)];

  // sambungan dibuat searah (kayak perintah S di SVG) biar ga patah
  for (let i = 4; i < p.length; i += 2) {
    const [, , c2, ujung] = kurva[kurva.length - 1];
    const cermin = { x: 2 * ujung.x - c2.x, y: 2 * ujung.y - c2.y };
    kurva.push([ujung, cermin, p[i], p[i + 1]]);
  }

  const d =
    `M${p[0].x} ${p[0].y}` +
    kurva
      .map(([, a, b, c]) => `C${a.x} ${a.y} ${b.x} ${b.y} ${c.x} ${c.y}`)
      .join("");

  // catat panjang vs posisi terbawah, buat nyocokin sama scroll
  const titik = [{ ...p[0], panjang: 0, terbawah: p[0].y }];
  for (const [a, b, c, e] of kurva) {
    for (let j = 1; j <= 80; j++) {
      const t = j / 80;
      const u = 1 - t;
      const hitung = (k) =>
        u * u * u * a[k] +
        3 * u * u * t * b[k] +
        3 * u * t * t * c[k] +
        t * t * t * e[k];
      const x = hitung("x");
      const y = hitung("y");
      const lalu = titik[titik.length - 1];
      titik.push({
        x,
        y,
        panjang: lalu.panjang + Math.hypot(x - lalu.x, y - lalu.y),
        terbawah: Math.max(lalu.terbawah, y),
      });
    }
  }

  return { d, titik, total: titik[titik.length - 1].panjang };
}

export default function ScrollLines({
  tebal = 32, // px, tebal inti garis
  className = "text-accent opacity-30 dark:opacity-10",
}) {
  const svgRef = useRef(null);
  const groupRefs = useRef([]);
  const [ukuran, setUkuran] = useState({ width: 0, height: 0 });
  const [garis, setGaris] = useState([]);
  const { enabled } = useAnimation();
  const gradientId = useId();

  // bentuk garis dihitung ulang kalau ukuran halaman berubah
  useEffect(() => {
    const resize = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setUkuran({ width, height });
      setGaris(JALUR.map((jalur) => buatGaris(jalur, width, height)));
    });
    resize.observe(svgRef.current);
    return () => resize.disconnect();
  }, []);

  useEffect(() => {
    const gambar = () => {
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      const progress = maxScroll > 0 ? window.scrollY / maxScroll : 1;
      // ujung garis ada di sekitar bagian bawah layar
      const ujung =
        -svgRef.current.getBoundingClientRect().top +
        window.innerHeight * (0.7 + 0.3 * progress);

      garis.forEach((g, i) => {
        let panjang = g.total;
        if (enabled && progress < 0.999) {
          const lewat = g.titik.find((t) => t.terbawah > ujung);
          if (lewat) panjang = lewat.panjang;
        }
        const group = groupRefs.current[i];
        if (!group) return;
        group.style.strokeDashoffset = g.total - panjang;
        group.style.visibility = panjang > 0 ? "visible" : "hidden";
      });
    };

    const frame = requestAnimationFrame(gambar);
    window.addEventListener("scroll", gambar, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", gambar);
    };
  }, [garis, enabled]);

  const lebar = Math.min(tebal, ukuran.width * 0.05); // di HP lebih tipis

  return (
    <svg
      ref={svgRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 -z-10 h-full w-full overflow-hidden ${className}`}
      fill="none"
    >
      <defs>
        {/* gradasi dari atas ke bawah: terang - redup - terang */}
        <linearGradient
          id={gradientId}
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="0"
          x2={ukuran.width}
          y2={ukuran.height}
          spreadMethod="reflect"
        >
          {[0, 0.25, 0.5, 0.75, 1].map((posisi, i) => (
            <stop
              key={posisi}
              offset={posisi}
              stopColor="currentColor"
              stopOpacity={i % 2 ? 0.35 : 1}
            />
          ))}
        </linearGradient>
      </defs>

      {garis.map((g, i) => (
        <g
          key={i}
          ref={(el) => (groupRefs.current[i] = el)}
          style={{
            strokeDasharray: `${g.total} ${g.total}`,
            strokeDashoffset: g.total,
            visibility: "hidden",
            transition: enabled ? "stroke-dashoffset .8s ease-out" : "none",
          }}
        >
          {LAPISAN.map((skala) => (
            <path
              key={skala}
              d={g.d}
              pathLength={g.total}
              stroke={`url(#${gradientId})`}
              strokeOpacity={0.2}
              strokeWidth={lebar * skala}
              strokeLinecap="round"
            />
          ))}
        </g>
      ))}
    </svg>
  );
}
