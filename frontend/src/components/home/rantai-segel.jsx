// components/home/rantai-segel.jsx
"use client";

import { useEffect, useRef } from "react";

const KENDOR = 1.1; // 1 = tegang, makin kecil rantai makin panjang & makin melorot (aman 0.85-0.98)
const GRAVITASI = 0.5; // berat rantai
const JARAK = 17; // jarak antar mata rantai (px)
const PANJANG_MATA = 25;
const LEBAR_MATA = 14;
const RADIUS = 110; // jangkauan dorongan kursor (px)
const DORONG = 3; // kekuatan dorong menjauh dari kursor
const SERET = 0.25; // seberapa ikut tertarik gerakan kursor
const REDAM = 0.985; // makin kecil makin cepat diam (jangan di bawah 0.95, nanti kaku)
const ITERASI = 40; // makin besar rantai makin kaku & dorongan makin merambat

const BERAT_GEMBOK = 1; // 1 = seringan mata rantai, makin kecil gembok makin berat (rantai makin melorot)
const KAKI = 12; // jarak kaki shackle dari tengah (px), tempat rantai nyantol
const BADAN_Y = 32; // posisi pusat badan gembok di bawah kaki shackle (px)

// ukuran gambar acuan (dari sketsa jalur)
const REF_W = 1366;
const REF_H = 768;

// posisi awal gembok di sketsa (tengah antara dua kaki shackle); setelah itu fisika yang atur
const GEMBOK = { x: 790, y: 420 };

// pin bulat di ujung rantai yang dikunci: [awal, akhir] per rantai
const PIN = [
  [true, true], // atas -> bawah: dua ujung dikunci di tepi layar
  [true, false], // kiri -> gembok: ujung akhir digantung di kaki kiri
  [true, false], // kanan -> gembok: ujung akhir digantung di kaki kanan
];

// waypoint jalur (koordinat sketsa). Ujung yang di luar layar sengaja
// dilebihkan supaya rantai keluar dari tepi layar.
const JALUR_A = [
  [300, -30],
  [400, 190],
  [570, 420],
  [800, 600],
  [1100, 720],
  [1330, 800],
];

// rantai 2: dari sisi kiri ke kaki kiri gembok (titik terakhir diisi otomatis)
const JALUR_B = [
  [-30, 232],
  [250, 340],
  [520, 400],
];

// rantai 3: dari sisi kanan ke kaki kanan gembok (titik terakhir diisi otomatis)
const JALUR_C = [
  [1410, 70],
  [1230, 220],
  [1000, 330],
  [880, 400],
];
// Catmull-Rom: halusin deretan waypoint jadi kurva rapat
function halus(pts) {
  const S = 30;
  const dense = [];
  const n = pts.length;
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(i + 2, n - 1)];
    for (let s = 0; s < S; s++) {
      const t = s / S;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a, b, c, d) =>
        0.5 *
        (2 * b +
          (-a + c) * t +
          (2 * a - 5 * b + 4 * c - d) * t2 +
          (-a + 3 * b - 3 * c + d) * t3);
      dense.push({
        x: f(p0.x, p1.x, p2.x, p3.x),
        y: f(p0.y, p1.y, p2.y, p3.y),
      });
    }
  }
  dense.push(pts[n - 1]);
  return dense;
}

// satu tali = deretan titik (w = 1/massa; 0 = dikunci). Bentuk awal cuma tebakan, fisika yang menyempurnakan
function buatTali(waypoint) {
  const dense = halus(waypoint);
  const kum = [0];
  for (let i = 1; i < dense.length; i++) {
    kum.push(
      kum[i - 1] +
        Math.hypot(dense[i].x - dense[i - 1].x, dense[i].y - dense[i - 1].y),
    );
  }
  const total = kum[kum.length - 1];
  const a = dense[0];
  const b = dense[dense.length - 1];
  const bentang = Math.hypot(b.x - a.x, b.y - a.y);

  // rantai lebih panjang dari jarak ujung ke ujung = ada slack
  const panjangRantai = total / KENDOR;
  // jumlah ruas ganjil, supaya dua ujungnya sama-sama mata yang menghadap depan
  const jumlah = 2 * Math.round((panjangRantai / JARAK - 1) / 2) + 1;
  const sisa = Math.max(0, jumlah * JARAK - bentang);
  const lendut = Math.sqrt((3 * bentang * sisa) / 8);

  const titik = [];
  let j = 0;
  for (let i = 0; i <= jumlah; i++) {
    const t = i / jumlah;
    const target = t * total;
    while (j < dense.length - 2 && kum[j + 1] < target) j++;
    const seg = kum[j + 1] - kum[j] || 1;
    const u = Math.min(1, Math.max(0, (target - kum[j]) / seg));
    const x = dense[j].x + (dense[j + 1].x - dense[j].x) * u;
    const y =
      dense[j].y +
      (dense[j + 1].y - dense[j].y) * u +
      Math.sin(Math.PI * t) * lendut;
    titik.push({ x, y, px: x, py: y, w: 1 });
  }
  return titik;
}

const sambung = (a, b, l) => ({ a, b, l });

// susun semua: tiga rantai + gembok (dua kaki + badan) jadi satu sistem
function buatSim(skala, gembok) {
  const A = buatTali(skala(JALUR_A));
  const B = buatTali([...skala(JALUR_B), { x: gembok.x - KAKI, y: gembok.y }]);
  const C = buatTali([...skala(JALUR_C), { x: gembok.x + KAKI, y: gembok.y }]);

  // ujung di tepi layar dikunci
  A[0].w = 0;
  A[A.length - 1].w = 0;
  B[0].w = 0;
  C[0].w = 0;

  // gembok: kaki kiri = ujung B, kaki kanan = ujung C, ditambah satu titik badan supaya selalu menggantung ke bawah
  const kiri = B[B.length - 1];
  const kanan = C[C.length - 1];
  const badan = {
    x: gembok.x,
    y: gembok.y + BADAN_Y,
    px: gembok.x,
    py: gembok.y + BADAN_Y,
    w: BERAT_GEMBOK,
  };
  kiri.w = BERAT_GEMBOK;
  kanan.w = BERAT_GEMBOK;
  kiri.x = kiri.px = gembok.x - KAKI;
  kiri.y = kiri.py = gembok.y;
  kanan.x = kanan.px = gembok.x + KAKI;
  kanan.y = kanan.py = gembok.y;

  const batas = [];
  for (const t of [A, B, C]) {
    for (let i = 0; i < t.length - 1; i++) {
      batas.push(sambung(t[i], t[i + 1], JARAK));
    }
  }
  // gembok kaku: segitiga kaki-kaki-badan
  const sisiBadan = Math.hypot(KAKI, BADAN_Y);
  batas.push(sambung(kiri, kanan, KAKI * 2));
  batas.push(sambung(kiri, badan, sisiBadan));
  batas.push(sambung(kanan, badan, sisiBadan));

  const sim = {
    tali: [A, B, C],
    kaki: { kiri, kanan },
    semua: [...A, ...B, ...C, badan],
    batas,
  };

  // biarkan semuanya jatuh dan diam sendiri, jadi awalnya sudah setimbang
  const diam = { x: 0, y: 0, vx: 0, vy: 0, aktif: false };
  for (let i = 0; i < 800; i++) langkah(sim, diam, 0.9);
  for (const p of sim.semua) {
    p.px = p.x;
    p.py = p.y;
  }
  return sim;
}

function langkah(sim, mouse, redam = REDAM) {
  // gravitasi + inersia (titik yang dikunci nggak bergerak)
  for (const p of sim.semua) {
    if (!p.w) continue;
    const vx = (p.x - p.px) * redam;
    const vy = (p.y - p.py) * redam;
    p.px = p.x;
    p.py = p.y;
    p.x += vx;
    p.y += vy + GRAVITASI;
  }

  // kursor mendorong dan menyeret titik di dekatnya
  if (mouse.aktif) {
    for (const p of sim.semua) {
      if (!p.w) continue;
      const dx = p.x - mouse.x;
      const dy = p.y - mouse.y;
      const d = Math.hypot(dx, dy);
      if (d < RADIUS && d > 0.001) {
        const k = 1 - d / RADIUS;
        p.x += (dx / d) * k * DORONG + mouse.vx * k * SERET;
        p.y += (dy / d) * k * DORONG + mouse.vy * k * SERET;
      }
    }
  }

  // jaga semua jarak tetap (mata rantai dan rangka gembok); arah bolak-balik biar merata
  const { batas } = sim;
  const m = batas.length;
  for (let it = 0; it < ITERASI; it++) {
    const balik = it % 2 === 1;
    for (let s = 0; s < m; s++) {
      const c = batas[balik ? m - 1 - s : s];
      const a = c.a;
      const b = c.b;
      const w = a.w + b.w;
      if (!w) continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      const k = (d - c.l) / d / w;
      a.x += dx * k * a.w;
      a.y += dy * k * a.w;
      b.x -= dx * k * b.w;
      b.y -= dy * k * b.w;
    }
  }
}

// ubah titik jadi path SVG mata rantai
function gambarRantai(titik) {
  let depan = "";
  let samping = "";
  for (let i = 0; i < titik.length - 1; i++) {
    const a = titik[i];
    const b = titik[i + 1];
    const panjang = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const ux = (b.x - a.x) / panjang;
    const uy = (b.y - a.y) / panjang;
    const cx = (a.x + b.x) / 2;
    const cy = (a.y + b.y) / 2;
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

export default function RantaiSegel() {
  const svgRef = useRef(null);
  const depanRefs = useRef([]);
  const sampingRefs = useRef([]);
  const pinRefs = useRef([]);
  const gembokRef = useRef(null);

  useEffect(() => {
    const svg = svgRef.current;
    const kurangGerak = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const mouse = { x: 0, y: 0, vx: 0, vy: 0, aktif: false };
    let sim = null;
    let frame = null;

    const bangun = () => {
      const { width: w, height: h } = svg.getBoundingClientRect();
      const sx = w / REF_W;
      const sy = h / REF_H;
      const skala = (arr) => arr.map(([x, y]) => ({ x: x * sx, y: y * sy }));
      sim = buatSim(skala, { x: GEMBOK.x * sx, y: GEMBOK.y * sy });
    };

    const gambar = () => {
      if (!sim) return;
      sim.tali.forEach((titik, k) => {
        const { depan, samping } = gambarRantai(titik);
        depanRefs.current[k]?.setAttribute("d", depan);
        sampingRefs.current[k]?.setAttribute("d", samping);
        const awal = titik[0];
        const akhir = titik[titik.length - 1];
        const pa = pinRefs.current[k * 2];
        const pb = pinRefs.current[k * 2 + 1];
        pa?.setAttribute("cx", awal.x);
        pa?.setAttribute("cy", awal.y);
        pb?.setAttribute("cx", akhir.x);
        pb?.setAttribute("cy", akhir.y);
      });

      // gembok ikut posisi dan kemiringan dua kakinya
      const { kiri, kanan } = sim.kaki;
      const mx = (kiri.x + kanan.x) / 2;
      const my = (kiri.y + kanan.y) / 2;
      const sudut =
        (Math.atan2(kanan.y - kiri.y, kanan.x - kiri.x) * 180) / Math.PI;
      gembokRef.current?.setAttribute(
        "transform",
        `translate(${mx.toFixed(1)} ${my.toFixed(1)}) rotate(${sudut.toFixed(2)})`,
      );
    };

    const loop = () => {
      mouse.vx *= 0.8;
      mouse.vy *= 0.8;
      langkah(sim, mouse);
      gambar();
      frame = requestAnimationFrame(loop);
    };

    const onMove = (e) => {
      const r = svg.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      mouse.vx = mouse.aktif ? x - mouse.x : 0;
      mouse.vy = mouse.aktif ? y - mouse.y : 0;
      mouse.x = x;
      mouse.y = y;
      mouse.aktif = true;
    };
    const onLeave = () => (mouse.aktif = false);

    bangun();

    if (kurangGerak) {
      // tanpa animasi: sudah setimbang dari buatSim, gambar sekali saja
      gambar();
      return;
    }

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("blur", onLeave);
    const resize = new ResizeObserver(() => {
      bangun();
      gambar();
    });
    resize.observe(svg);
    frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
    };
  }, []);
  const pin = (k) =>
    PIN[k].map(
      (ada, j) =>
        ada && (
          <circle
            key={`${k}-${j}`}
            ref={(el) => (pinRefs.current[k * 2 + j] = el)}
            r="7"
            fill="currentColor"
          />
        ),
    );

  const rantai = (k) => (
    <g key={k}>
      <path
        ref={(el) => (depanRefs.current[k] = el)}
        stroke="currentColor"
        strokeWidth="3.5"
      />
      <path
        ref={(el) => (sampingRefs.current[k] = el)}
        stroke="currentColor"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </g>
  );

  return (
    <>
      {/* rantai bergembok (kiri + kanan), di belakang rantai polos */}
      <svg
        ref={svgRef}
        data-speed="2"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30 h-full w-full overflow-visible text-accent"
        fill="none"
      >
        {rantai(1)}
        {rantai(2)}
        {pin(1)}
        {pin(2)}

        <g ref={gembokRef}>
          <path
            d="M-12 16V0A12 12 0 0 1 12 0V16"
            stroke="currentColor"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <rect
            x="-22"
            y="14"
            width="44"
            height="36"
            rx="7"
            stroke="currentColor"
            strokeWidth="3.5"
            fill="currentColor"
          />
          <circle cx="0" cy="28" r="4.5" fill="#1a1a1a" />
          <path
            d="M0 30V40"
            stroke="#1a1a1a"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </g>
      </svg>

      {/* rantai polos (atas -> bawah), paling depan */}
      <svg
        data-speed="2.5"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-40 h-full w-full overflow-visible text-accent"
        fill="none"
      >
        {rantai(0)}
        {pin(0)}
      </svg>
    </>
  );
}
