"use client";

import { useEffect, useState } from "react";
import Image from "next/image.js";
import Link from "next/link.js";
import { usePathname } from "next/navigation.js";
import { IoClose, IoMenu } from "react-icons/io5";
import Button from "../button.jsx";
import ThemeToggle from "../theme-toggle.jsx";
import AnimationToggle from "./animation-toggle";
import { appData } from "../../data/app.js";

const LINKS = [
  { id: "features", label: "Fitur unggulan" },
  { id: "price", label: "Harga" },
  { id: "faq", label: "FAQ" },
];

// latar navbar dan menu, biar sama persis
// blur jangan kegedean, nanti isi di belakang lebur jadi satu warna rata
const KACA = "bg-landing/50 backdrop-blur-xl";

function Logo({ onClick }) {
  return (
    <Link href="#top" onClick={onClick} className="flex items-center">
      <Image
        alt="potomanager logo"
        src={appData.logo_url}
        width={56}
        height={56}
      />
      <p className="text-base text-secondary">{appData.name}</p>
    </Link>
  );
}

function Titik({ aktif, className = "" }) {
  return (
    <span
      aria-hidden="true"
      className={`size-2 rounded-full bg-accent transition-transform duration-300 ${
        aktif ? "scale-100" : "scale-0"
      } ${className}`}
    />
  );
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(null);
  const pathname = usePathname();
  const close = () => setOpen(false);

  // cari section yang lagi dilihat, jalan terus biar titik di desktop ikut
  useEffect(() => {
    const cekSection = () => {
      const garis = window.innerHeight * 0.4;
      const kena = LINKS.find(({ id }) => {
        const rect = document.getElementById(id)?.getBoundingClientRect();
        return rect && rect.top <= garis && rect.bottom > garis;
      });
      setActive(kena?.id ?? null);
    };

    cekSection();
    window.addEventListener("scroll", cekSection, { passive: true });
    window.addEventListener("resize", cekSection);
    return () => {
      window.removeEventListener("scroll", cekSection);
      window.removeEventListener("resize", cekSection);
    };
  }, [pathname]);

  useEffect(() => {
    if (!open) return;

    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <nav className="w-full h-16 relative">
      {/* satu latar buat navbar sekaligus menu, tingginya ikut melar pas dibuka */}
      <div
        className={`absolute top-0 inset-x-0 ${KACA} border-b transition-[border-color,box-shadow] duration-300 lg:border-transparent lg:shadow-none ${
          open ? "border-secondary/10 shadow-xl" : "border-transparent"
        }`}
      >
        {/* tempat buat baris navbar */}
        <div className="h-16" />

        {/* menu selalu ada, tingginya 0fr ke 1fr biar buka tutupnya bisa dianimasikan */}
        <div
          className={`lg:hidden grid transition-all duration-300 ease-out ${
            open
              ? "visible opacity-100 grid-rows-[1fr]"
              : "invisible opacity-0 grid-rows-[0fr]"
          }`}
        >
          <div className="overflow-hidden">
            <div className="px-6 py-5 flex flex-col gap-5">
              <Logo onClick={close} />

              {LINKS.map(({ id, label }) => (
                <Link
                  key={id}
                  href={`/#${id}`}
                  onClick={close}
                  aria-current={active === id ? "location" : undefined}
                  className="flex items-center gap-2 py-1 text-secondary"
                >
                  {label}
                  <Titik aktif={active === id} />
                </Link>
              ))}

              <div className="flex items-center gap-2">
                <AnimationToggle />
                <ThemeToggle />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="relative h-16 flex items-center">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-label={open ? "Tutup menu" : "Buka menu"}
          aria-expanded={open}
          className="lg:hidden ml-4 p-2 text-secondary cursor-pointer"
        >
          {open ? <IoClose size={26} /> : <IoMenu size={26} />}
        </button>

        <div className="hidden lg:flex ml-8">
          <Logo />
        </div>

        <div className="hidden lg:flex mx-auto gap-8 xl:absolute xl:left-1/2 xl:-translate-x-1/2 xl:gap-24">
          {LINKS.map(({ id, label }) => (
            <Link
              key={id}
              href={`/#${id}`}
              aria-current={active === id ? "location" : undefined}
              className="relative"
            >
              {label}
              <Titik
                aktif={active === id}
                className="absolute left-1/2 -translate-x-1/2 -bottom-3"
              />
            </Link>
          ))}
        </div>

        <div className="ml-auto mr-4 lg:mr-8 flex gap-2">
          <div className="hidden lg:flex gap-2">
            <AnimationToggle />
            <ThemeToggle />
          </div>
          <Button href={"/auth/register"} label="Daftar Sekarang" />
        </div>
      </div>
    </nav>
  );
}
