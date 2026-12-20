"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import Image from "next/image.js";
import { usePathname, useRouter } from "next/navigation";
import {
  FiChevronsLeft,
  FiChevronsRight,
  FiChevronUp,
  FiMenu,
  FiX,
} from "react-icons/fi";
import { TbReportAnalyticsFilled, TbWorld } from "react-icons/tb";
import { FaInstagram, FaListUl } from "react-icons/fa";
import { HiMiniInboxArrowDown } from "react-icons/hi2";
import { useSubscription } from "../../features/user/subscription/hooks.js";
import { usesProQuota } from "../../lib/settings-utils.js";
import {
  IoHome,
  IoClipboard,
  IoPeople,
  IoCalendar,
  IoCash,
  IoWallet,
  IoCheckbox,
  IoGitNetwork,
  IoFunnel,
  IoSettings,
  IoChatbubbles,
  IoPerson,
  IoLogOut,
  IoDocument,
} from "react-icons/io5";
import TopbarActions from "./topbar-actions.jsx"; // sesuaikan path
import { getPage } from "./page-config.js"; // sesuaikan path
import NotificationBell from "./notifications/notification-bell.jsx";
import HelpButton from "./help/help-button.jsx";
import { useLogout } from "../../features/auth/hooks.js";
import Button from "../button.jsx";
const MENU_GROUPS = [
  {
    title: "Utama",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: IoHome },
      { label: "Kalender", href: "/calendar", icon: IoCalendar },
    ],
  },
  {
    title: "Booking & Klien",
    items: [
      {
        label: "Permintaan Booking",
        href: "/booking-requests",
        icon: HiMiniInboxArrowDown,
      },
      { label: "Booking", href: "/booking", icon: IoClipboard },
      { label: "Pipeline", href: "/pipeline", icon: IoFunnel },
      { label: "Klien", href: "/client", icon: IoPeople },
    ],
  },
  {
    title: "Alur & Template",
    items: [
      { label: "Alur Kerja", href: "/workflow", icon: IoGitNetwork },
      { label: "Template Ceklis", href: "/checklist", icon: IoCheckbox },
      { label: "Template Chat", href: "/chat-template", icon: IoChatbubbles },
    ],
  },
  {
    title: "Layanan & Promosi",
    items: [
      { label: "Paket Layanan", href: "/packages", icon: FaListUl },
      { label: "Website", href: "/company-profile", icon: TbWorld },
      { label: "Kolase Instagram", href: "/collages", icon: FaInstagram },
    ],
  },
  {
    title: "Keuangan",
    items: [
      {
        label: "Modal setiap booking",
        href: "/modal-template",
        icon: IoWallet,
      },
      { label: "Biaya Tambahan", href: "/additional-cost", icon: IoCash },
      {
        label: "Laporan Keuangan",
        href: "/report",
        icon: TbReportAnalyticsFilled,
      },
    ],
  },
];
const ITEM_BASE =
  "flex items-center gap-3 rounded-full text-sm font-medium transition-colors duration-500 ease-out";

const MENU_ITEM =
  "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium outline-none transition-colors duration-150";

function initials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

function SweepPaper({ phase, className = "", onEnd }) {
  return (
    <span
      aria-hidden
      data-phase={phase}
      onAnimationEnd={onEnd}
      className={`sweep pointer-events-none absolute inset-0 -z-10 ${className}`}
    />
  );
}

function NavItem({ item, collapsed, active, onNavigate }) {
  const Icon = item.icon;
  const rowActive = active && !collapsed; // lebar: seluruh baris oranye
  const iconActive = active && collapsed; // ciut: hanya lingkaran ikon oranye

  const [hoverPhase, setHoverPhase] = useState("idle"); // idle | in | out
  const [activePhase, setActivePhase] = useState(active ? "on" : "idle"); // idle | in | on | out
  const prevActive = useRef(active);

  // Animasikan hanya saat status active berubah (bukan saat pertama render)
  useEffect(() => {
    if (prevActive.current === active) return;
    prevActive.current = active;
    setActivePhase(active ? "in" : "out");
  }, [active]);

  const endHover = () => setHoverPhase((p) => (p === "out" ? "idle" : p));
  const endActive = () =>
    setActivePhase((p) => (p === "in" ? "on" : p === "out" ? "idle" : p));

  return (
    <li>
      <Link
        href={item.href}
        onClick={onNavigate}
        onMouseEnter={() => setHoverPhase("in")}
        onMouseLeave={() => setHoverPhase((p) => (p === "in" ? "out" : p))}
        title={collapsed ? item.label : undefined}
        aria-current={active ? "page" : undefined}
        className={`${ITEM_BASE} relative isolate overflow-hidden px-2 py-2 ${
          rowActive ? "text-primary" : "text-secondary/70 hover:text-secondary"
        }`}
      >
        {/* hover */}
        <SweepPaper
          phase={hoverPhase}
          onEnd={endHover}
          className="bg-secondary/[0.06]"
        />

        {/* active (baris penuh, hanya saat sidebar lebar) */}
        <SweepPaper
          phase={activePhase}
          onEnd={endActive}
          className={`bg-accent ${collapsed ? "hidden" : ""}`}
        />

        <div className="relative isolate flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary p-2">
          {/* active (lingkaran ikon, hanya saat sidebar ciut) */}
          <SweepPaper
            phase={activePhase}
            onEnd={endActive}
            className={`bg-accent ${collapsed ? "" : "hidden"}`}
          />
          <Icon
            size={18}
            aria-hidden="true"
            className={`transition-colors duration-500 ${
              iconActive ? "text-primary" : "text-secondary"
            }`}
          />
        </div>

        <span
          className={`truncate whitespace-nowrap transition-opacity duration-200 ${
            collapsed ? "opacity-0" : "opacity-100"
          }`}
        >
          {item.label}
        </span>
      </Link>
    </li>
  );
}

// Judul kelompok. Tingginya tetap, jadi posisi ikon tidak melompat saat
// sidebar diciutkan: judul memudar, garis pemisah muncul.
function GroupHeading({ title, collapsed, first }) {
  return (
    <div className={`relative flex h-7 items-end ${first ? "" : "mt-2"}`}>
      <span
        className={`whitespace-nowrap px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-secondary/50 transition-opacity duration-200 ${
          collapsed ? "opacity-0" : "opacity-100"
        }`}
      >
        {title}
      </span>
      {!first && (
        <span
          aria-hidden="true"
          className={`absolute inset-x-2 bottom-1.5 h-px bg-secondary/15 transition-opacity duration-200 ${
            collapsed ? "opacity-100" : "opacity-0"
          }`}
        />
      )}
    </div>
  );
}

// Satu tombol akun di dasar sidebar. Menu (Akun, Pengaturan, Keluar)
// dirender lewat portal ke <body> supaya tidak terpotong overflow-hidden
// milik sidebar, terutama saat sidebar sedang ciut.
function AccountMenu({ user, collapsed, settingsActive, onNavigate }) {
  const pathname = usePathname();
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const [pos, setPos] = useState(null); // null = tertutup
  const open = pos !== null;
  const { mutate: logout } = useLogout();
  const router = useRouter();

  // Tag dari status langganan (sama dengan getAccess di backend):
  // TRIAL / ACTIVE = kuota PRO, selain itu FREE. null = data belum dimuat.
  const { data: sub } = useSubscription();
  const isPro = usesProQuota(sub);
  const tag = !sub
    ? null
    : sub.status === "TRIAL"
      ? "Trial"
      : isPro
        ? "Pro"
        : "Free";

  // Tutup saat pindah halaman atau sidebar diciutkan/diperluas
  useEffect(() => {
    setPos(null);
  }, [pathname, collapsed]);

  useEffect(() => {
    if (!open) return;

    const onDown = (e) => {
      if (
        menuRef.current?.contains(e.target) ||
        triggerRef.current?.contains(e.target)
      )
        return;
      setPos(null);
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        setPos(null);
        triggerRef.current?.focus();
      }
    };
    const onResize = () => setPos(null);

    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onResize);
    menuRef.current?.querySelector('[role="menuitem"]')?.focus();

    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  const toggle = () => {
    if (open) return setPos(null);
    const r = triggerRef.current.getBoundingClientRect();
    const width = Math.max(r.width, 220);
    setPos({
      width,
      left: Math.max(8, Math.min(r.left, window.innerWidth - width - 8)),
      bottom: window.innerHeight - r.top + 8,
    });
  };

  const onMenuKey = (e) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const items = [...menuRef.current.querySelectorAll('[role="menuitem"]')];
    const i = items.indexOf(document.activeElement);
    const next =
      e.key === "ArrowDown"
        ? (i + 1) % items.length
        : (i - 1 + items.length) % items.length;
    items[next].focus();
  };

  const pick = () => {
    setPos(null);
    onNavigate?.(); // menutup drawer di mobile
  };

  const handleLogout = () => {
    pick(); // tutup menu + drawer mobile
    logout(undefined, {
      onSettled: () => router.replace("/auth/login"),
    });
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={toggle}
        aria-haspopup="menu"
        aria-expanded={open}
        title={collapsed ? `${user.name} · Akun` : undefined}
        className={`group flex w-full items-center gap-3 rounded-full p-2 text-left transition-colors duration-150 hover:bg-secondary/[0.06] ${
          open || settingsActive ? "bg-secondary/[0.06]" : ""
        }`}
      >
        <div className="relative size-[34px] shrink-0">
          <div className="relative flex size-full items-center justify-center overflow-hidden rounded-full bg-accent text-sm font-bold text-primary">
            {user.avatar_url ? (
              <Image
                alt={`${user.name} profile picture`}
                src={user.avatar_url}
                fill
                className="object-cover"
              />
            ) : (
              initials(user.name)
            )}
          </div>

          {/* Tag plan menempel di foto, hanya saat sidebar ciut */}
          {tag && (
            <span
              className={`absolute -right-3 -top-2 z-10 rounded-full px-1.5 py-0.5 text-[9px] font-semibold leading-none text-primary transition-opacity duration-200 ${
                isPro ? "bg-accent" : "bg-secondary"
              } ${collapsed ? "opacity-100" : "opacity-0"}`}
            >
              {tag}
            </span>
          )}
        </div>

        <div
          className={`min-w-0 flex-1 transition-opacity duration-200 ${
            collapsed ? "opacity-0" : "opacity-100"
          }`}
        >
          <div className="flex items-center gap-2">
            <p className="truncate text-sm font-semibold text-secondary">
              {user.name}
            </p>
            {tag && (
              <span
                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold leading-none text-primary ${
                  isPro ? "bg-accent" : "bg-secondary"
                }`}
              >
                {tag}
              </span>
            )}
          </div>
          <p className="truncate text-xs text-secondary/60">{user.email}</p>
        </div>

        <FiChevronUp
          aria-hidden="true"
          className={`shrink-0 text-secondary/50 transition-[opacity,transform] duration-200 ${
            collapsed ? "opacity-0" : "opacity-100"
          } ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label="Menu akun"
            onKeyDown={onMenuKey}
            style={{ left: pos.left, bottom: pos.bottom, width: pos.width }}
            className="fixed z-[70] origin-bottom-left rounded-2xl border border-secondary/10 bg-primary p-1.5 shadow-xl animate-in fade-in-0 zoom-in-95 duration-150 motion-reduce:animate-none"
          >
            <Link
              href="/profile"
              role="menuitem"
              onClick={pick}
              className={`${MENU_ITEM} text-secondary/80 hover:bg-secondary/[0.07] hover:text-secondary focus-visible:bg-secondary/[0.07]`}
            >
              <IoPerson size={18} aria-hidden="true" />
              Akun
            </Link>
            <Link
              href="/settings"
              role="menuitem"
              onClick={pick}
              className={`${MENU_ITEM} text-secondary/80 hover:bg-secondary/[0.07] hover:text-secondary focus-visible:bg-secondary/[0.07]`}
            >
              <IoSettings size={18} aria-hidden="true" />
              Pengaturan
            </Link>

            <div
              aria-hidden="true"
              className="mx-2 my-1 h-px bg-secondary/10"
            />
            <Button
              type="button"
              role="menuitem"
              onClick={handleLogout}
              label={"Keluar"}
              Icon={IoLogOut}
              cancel
              className="w-full p-3 rounded-xl"
            >
              Keluar
            </Button>
          </div>,
          document.body,
        )}
    </>
  );
}

function MenuBody({
  collapsed,
  isActive,
  onNavigate,
  user,
  onLogout,
  mobile = false,
}) {
  return (
    <>
      <nav
        aria-label="Menu utama"
        className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden p-3"
      >
        {MENU_GROUPS.map((group, gi) => (
          <div key={group.title} role="group" aria-label={group.title}>
            <GroupHeading
              title={group.title}
              collapsed={collapsed}
              first={gi === 0}
            />
            <ul className="flex flex-col gap-1">
              {group.items.map((item) => (
                <NavItem
                  key={item.href}
                  item={item}
                  collapsed={collapsed}
                  active={isActive(item.href)}
                  onNavigate={onNavigate}
                />
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* Bawah: satu tombol akun, selalu terlihat (tidak ikut tergulir) */}
      <div
        className={`shrink-0 border-t border-secondary/15 p-3 ${
          mobile ? "pb-[max(0.75rem,env(safe-area-inset-bottom))]" : ""
        }`}
      >
        <AccountMenu
          user={user}
          collapsed={collapsed}
          settingsActive={isActive("/pengaturan")}
          onNavigate={onNavigate}
          onLogout={onLogout}
        />
      </div>
    </>
  );
}

export default function Sidebar({ user, app, onLogout }) {
  const [collapsed, setCollapsed] = useState(false); // desktop
  const [open, setOpen] = useState(false); // drawer mobile
  const pathname = usePathname();
  const mobileTitle = getPage(pathname)?.title(user) ?? app.name;

  const isActive = (href) =>
    href === "/dashboard"
      ? pathname === href
      : pathname === href || pathname.startsWith(`${href}/`);

  // Tutup drawer saat pindah halaman
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Saat drawer terbuka: tutup dengan Esc, dan kunci scroll halaman
  useEffect(() => {
    if (!open) return;

    const onKey = (e) => e.key === "Escape" && setOpen(false);
    const prevOverflow = document.body.style.overflow;

    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  return (
    <>
      {/* ===== MOBILE: top bar dengan burger ===== */}
      <header className="sticky top-0 z-30 flex h-14 w-full shrink-0 items-center gap-2 border-b border-secondary/15 bg-surface px-3 md:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Buka menu"
          aria-expanded={open}
          aria-controls="mobile-drawer"
          className="flex size-10 shrink-0 items-center justify-center rounded-lg text-secondary/70 transition-colors hover:bg-secondary/10 hover:text-secondary"
        >
          <FiMenu size={20} aria-hidden="true" />
        </button>

        <span className="min-w-0 flex-1 truncate text-base font-bold text-secondary">
          {mobileTitle}
        </span>

        <div className="flex shrink-0 items-center gap-2">
          <HelpButton /> {/* ganti <Button ... label="?" /> yang lama */}
          <NotificationBell timeZone={user?.timezone} />
          <TopbarActions user={user} compact />
        </div>
      </header>

      {/* ===== MOBILE: backdrop + drawer ===== */}
      <div
        onClick={() => setOpen(false)}
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-black/50 transition-opacity duration-200 motion-reduce:transition-none md:hidden ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        id="mobile-drawer"
        aria-label="Menu navigasi"
        className={`fixed inset-y-0 left-0 z-50 flex w-64 max-w-[80vw] flex-col border-r border-secondary/15 bg-primary transition-[transform,visibility] duration-200 motion-reduce:transition-none md:hidden ${
          open ? "translate-x-0" : "invisible -translate-x-full"
        }`}
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-secondary/15 px-3">
          <span className="truncate px-2 text-base font-bold text-secondary">
            {app.name}
          </span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Tutup menu"
            className="flex size-10 items-center justify-center rounded-lg text-secondary/60 transition-colors hover:bg-secondary/10 hover:text-secondary"
          >
            <FiX size={20} aria-hidden="true" />
          </button>
        </div>

        <MenuBody
          collapsed={false}
          isActive={isActive}
          onNavigate={() => setOpen(false)}
          user={user}
          onLogout={onLogout}
          mobile
        />
      </aside>

      {/* ===== DESKTOP: sidebar yang bisa diciutkan ===== */}
      <aside
        className={`sticky top-0 hidden h-dvh shrink-0 flex-col overflow-hidden border-r border-secondary/15 bg-surface transition-[width] duration-200 motion-reduce:transition-none md:flex ${
          collapsed ? "w-[74px]" : "w-60"
        }`}
      >
        <div
          className={`flex h-16 shrink-0 items-center justify-between border-b border-secondary/15 transition-[padding] duration-200 ${
            collapsed ? "px-[21px]" : "px-3"
          }`}
        >
          <span
            className={`flex items-center overflow-hidden whitespace-nowrap text-base font-bold text-secondary transition-[max-width,opacity] duration-200 ${
              collapsed ? "max-w-0 opacity-0" : "max-w-40 px-2 opacity-100"
            }`}
          >
            <Image
              alt={`${app.name} logo`}
              src={app.logo_url}
              width={50}
              height={50}
            />{" "}
            {app.name}
          </span>

          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
            aria-expanded={!collapsed}
            className="flex size-8 shrink-0 items-center justify-center rounded-lg text-secondary/60 transition-colors hover:bg-secondary/10 hover:text-secondary"
          >
            {collapsed ? (
              <FiChevronsRight size={18} aria-hidden="true" />
            ) : (
              <FiChevronsLeft size={18} aria-hidden="true" />
            )}
          </button>
        </div>

        <MenuBody
          collapsed={collapsed}
          isActive={isActive}
          user={user}
          onLogout={onLogout}
        />
      </aside>
    </>
  );
}
