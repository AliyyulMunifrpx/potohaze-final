"use client";

import { useState } from "react";
import Link from "next/link";
import { IoAdd, IoRemove } from "react-icons/io5";
import { appData } from "../../../data/app.js";
import Button from "../../button.jsx";
import SpinningFan from "./../spinning-fan";
import GridBackground from "../grid-background.jsx";
import Parallax from "../parallax.jsx";

const FAQ = [
  {
    tanya: "Apa itu potomanager?",
    jawab:
      "Aplikasi web untuk fotografer: catat klien, booking, jadwal, pembayaran, dan progres kerja di satu tempat. Ada juga halaman profil usaha dan tautan pelacakan buat klien.",
  },
  {
    tanya: "Apakah gratis?",
    jawab:
      "Ada paket Free yang bisa dipakai selamanya dengan batas tertentu (5 booking, 2 jenis layanan, 5 klien). Kalau kerjaan makin ramai, upgrade ke Pro mulai Rp20.000 per bulan.",
  },
  {
    tanya: "Foto klien disimpan di potomanager?",
    jawab:
      "Tidak. Foto tetap di tempat yang biasa kamu pakai, misalnya Google Drive. Kamu cukup menautkan folder untuk seleksi foto, jadi tidak ada biaya storage.",
  },
  {
    tanya: "Bedanya Pro bulanan dan tahunan?",
    jawab:
      "Fiturnya sama. Pro tahunan Rp200.000 untuk 365 hari, jadi lebih hemat 60 hari dibanding bayar bulanan.",
  },
  {
    tanya: "Bagaimana cara bayarnya? Aman?",
    jawab:
      "Pembayaran lewat Midtrans, dengan pilihan metode seperti transfer bank, e-wallet, dan QRIS. Kami tidak menyimpan data kartu atau rekening kamu.",
  },
  {
    tanya: "Apakah langganan diperpanjang otomatis?",
    jawab:
      "Tidak. Kamu bayar per periode dan memperpanjang sendiri kalau mau lanjut.",
  },
  {
    tanya: "Kalau berhenti di tengah jalan, uangnya kembali?",
    jawab: (
      <>
        Pro tetap aktif sampai masa berlakunya habis. Dana hanya dikembalikan
        kalau ada pembayaran ganda atau kesalahan sistem. Detailnya ada di{" "}
        <Link
          href="/pembayaran-dan-pengembalian"
          className="text-accent underline underline-offset-4"
        >
          Kebijakan Pembayaran dan Pengembalian Dana
        </Link>
        .
      </>
    ),
  },
  {
    tanya: "Data saya hilang kalau Pro habis?",
    jawab:
      "Tidak. Akunmu kembali ke batas paket Free dan datamu tetap tersimpan.",
  },
  {
    tanya: "Klien perlu daftar untuk lihat progres?",
    jawab:
      "Tidak. Kamu kirim satu tautan, dan klien bisa cek progres tanpa akun.",
  },
  {
    tanya: "Bisa dipakai di HP?",
    jawab: "Bisa dibuka dari browser di HP dan laptop.",
  },
];

export default function FaqSection() {
  const [buka, setBuka] = useState(0); // yang pertama kebuka dari awal

  return (
    <GridBackground fade="circle" className="overflow-x-clip">
      <Parallax />
      <section id="faq" className="w-full px-4">
        {/* fan: paling depan */}
        <div
          data-speed="-0.2"
          className="pointer-events-none absolute z-20 -left-88 md:-left-56 top-200 md:top-100"
        >
          <SpinningFan className="scale-140" />
        </div>

        {/* faq: di depan grid */}
        <div
          data-speed="0.06"
          className="relative z-10 max-w-6xl mx-auto rounded-3xl py-4 md:p-10 grid gap-10 lg:grid-cols-[2fr_3fr]"
        >
          {/* kiri: judul di atas, kontak di bawah, nempel pas discroll */}
          <div className="flex flex-col justify-between gap-10 lg:sticky lg:top-40 lg:self-start lg:min-h-[28rem]">
            <div>
              <h2 className="mt-4 text-4xl md:text-5xl leading-tight text-secondary">
                Pertanyaan yang sering ditanyain
              </h2>
            </div>

            <div>
              <p className="text-lg font-semibold text-secondary">
                Masih ada pertanyaan?
              </p>
              <p className="mt-2 max-w-xs text-sm text-secondary/60">
                Tenang, tanya aja. Kirim email, nanti kami bantu jawab.
              </p>
              <Button
                type="button"
                label="Hubungi kami"
                onClick={() =>
                  (window.location.href = `mailto:${appData.email}`)
                }
                className="mt-4 text-sm"
              />
            </div>
          </div>

          {/* kanan: daftar pertanyaan */}
          <div className="flex flex-col gap-3">
            {FAQ.map((item, i) => {
              const aktif = buka === i;
              const Ikon = aktif ? IoRemove : IoAdd;

              return (
                <div key={item.tanya} className="rounded-xl bg-surface">
                  <h3>
                    <button
                      type="button"
                      id={`faq-tanya-${i}`}
                      aria-expanded={aktif}
                      aria-controls={`faq-jawab-${i}`}
                      onClick={() => setBuka(aktif ? null : i)}
                      className="w-full grid grid-cols-[2.5rem_1fr_auto] items-center gap-2 px-4 py-4 text-left text-secondary cursor-pointer"
                    >
                      <span className="text-sm text-secondary/40">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="font-medium">{item.tanya}</span>
                      <Ikon
                        aria-hidden="true"
                        className={`text-xl ${aktif ? "text-accent" : ""}`}
                      />
                    </button>
                  </h3>

                  {/* trik grid 0fr -> 1fr biar tingginya bisa dianimasikan */}
                  <div
                    id={`faq-jawab-${i}`}
                    role="region"
                    aria-labelledby={`faq-tanya-${i}`}
                    className={`grid transition-all duration-300 ease-out ${
                      aktif
                        ? "grid-rows-[1fr] visible opacity-100"
                        : "grid-rows-[0fr] invisible opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      {/* pl-16 biar sejajar sama teks pertanyaan */}
                      <p className="pl-16 pr-10 pb-5 text-sm leading-relaxed text-secondary/60">
                        {item.jawab}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </GridBackground>
  );
}
