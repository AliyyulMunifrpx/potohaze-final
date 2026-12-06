"use client";
import { useEffect, useRef } from "react";

const TAU = Math.PI * 2;

// Random dengan seed, jadi susunannya tetap sama setiap render
function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Rotasi titik 3D (Y, lalu X, lalu Z)
function rot([x, y, z], ax, ay, az) {
  let c = Math.cos(ay),
    s = Math.sin(ay);
  [x, z] = [x * c + z * s, -x * s + z * c];
  c = Math.cos(ax);
  s = Math.sin(ax);
  [y, z] = [y * c - z * s, y * s + z * c];
  c = Math.cos(az);
  s = Math.sin(az);
  [x, y] = [x * c - y * s, x * s + y * c];
  return [x, y, z];
}

const ring = (n, r, y) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = (i / n) * TAU;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  });

function boxLines(sx, sy, sz) {
  const V = [];
  for (const x of [-1, 1])
    for (const y of [-1, 1])
      for (const z of [-1, 1]) V.push([x * sx, y * sy, z * sz]);
  const lines = [];
  for (let i = 0; i < 8; i++)
    for (const b of [1, 2, 4]) {
      const j = i ^ b;
      if (j > i) lines.push([V[i], V[j]]);
    }
  return lines;
}

// Urutan: 0 kubus, 1 balok, 2 prisma, 3 limas, 4 tabung, 5 bola
const BUILDERS = [
  () => ({ lines: boxLines(0.8, 0.8, 0.8) }),
  (rand) => ({
    lines: boxLines(
      0.55 + rand() * 0.6,
      0.4 + rand() * 0.7,
      0.55 + rand() * 0.6,
    ),
  }),
  (rand) => {
    const n = 3 + Math.floor(rand() * 4);
    const h = 0.7 + rand() * 0.5;
    const top = ring(n, 0.9, -h);
    const bot = ring(n, 0.9, h);
    const lines = [top, bot];
    for (let i = 0; i < n; i++) lines.push([top[i], bot[i]]);
    return { lines };
  },
  (rand) => {
    const n = 3 + Math.floor(rand() * 3);
    const base = ring(n, 1, 0.7);
    const apex = [0, -1.1, 0];
    const lines = [base];
    for (let i = 0; i < n; i++) lines.push([apex, base[i]]);
    return { lines };
  },
  (rand) => {
    const h = 0.6 + rand() * 0.6;
    const top = ring(24, 0.8, -h);
    const bot = ring(24, 0.8, h);
    const lines = [top, bot];
    for (let i = 0; i < 24; i += 3) lines.push([top[i], bot[i]]);
    return { lines };
  },
  () => {
    const lines = [];
    for (const y of [-0.55, 0, 0.55])
      lines.push(ring(28, Math.sqrt(1 - y * y), y));
    for (const phi of [0, Math.PI / 3, (2 * Math.PI) / 3]) {
      lines.push(
        Array.from({ length: 29 }, (_, i) => {
          const a = (i / 28) * TAU;
          return [
            Math.cos(a) * Math.cos(phi),
            Math.sin(a),
            Math.cos(a) * Math.sin(phi),
          ];
        }),
      );
    }
    return { lines, sil: true };
  },
];

export default function SolidsBackground({
  color = "#ffffff",
  seed = 212,
  count = 3, // jumlah bentuk (selang-seling kiri atas, kanan bawah)
  shapes = null, // contoh: [0, 3] = kubus + limas. null = acak dari seed
  reachFactor = 0.5, // seberapa jauh bentuk dari pojok
}) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");

    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = w + "px";
      canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.lineJoin = "round";

      const rand = mulberry32(seed);
      const reach = Math.max(w, h) * reachFactor;

      for (let k = 0; k < count; k++) {
        const fromTL = k % 2 === 0;
        const r = reach * (0.1 + rand() * 0.45);
        const th = rand() * (Math.PI / 2);
        const cx = fromTL ? r * Math.cos(th) : w - r * Math.cos(th);
        const cy = fromTL ? r * Math.sin(th) : h - r * Math.sin(th);
        const s = 80 + rand() * 50;
        const near = 1 - r / reach;

        const pick = Math.floor(rand() * BUILDERS.length);
        const idx = shapes ? shapes[k % shapes.length] : pick;
        const shape = BUILDERS[idx](rand);

        const ax = 0.35 + rand() * 0.8;
        const ay = rand() * TAU;
        const az = (rand() - 0.5) * 0.7;

        const pts = shape.lines.map((line) =>
          line.map((p) => {
            const [x, y] = rot(p, ax, ay, az);
            return [cx + x * s, cy + y * s];
          }),
        );

        // dua lapis garis dengan geseran tipis = efek sketsa
        for (let pass = 0; pass < 2; pass++) {
          const ox = (rand() - 0.5) * 1.6;
          const oy = (rand() - 0.5) * 1.6;
          ctx.globalAlpha = (0.3 + 0.7 * near) * (pass === 0 ? 1 : 0.45);
          ctx.beginPath();
          for (const line of pts) {
            line.forEach(([x, y], i) =>
              i ? ctx.lineTo(x + ox, y + oy) : ctx.moveTo(x + ox, y + oy),
            );
          }
          if (shape.sil) {
            ctx.moveTo(cx + s + ox, cy + oy);
            ctx.arc(cx + ox, cy + oy, s, 0, TAU);
          }
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    };

    draw();
    window.addEventListener("resize", draw);
    return () => window.removeEventListener("resize", draw);
  }, [color, seed, count, shapes, reachFactor]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none"
    />
  );
}
