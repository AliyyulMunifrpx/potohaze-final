"use client";

// Taruh sebagai components/user/notifications/notification-bell.jsx
// Lonceng notifikasi di topbar: badge angka belum dibaca (polling 60 detik, hanya saat tab terlihat)
// dan dropdown daftar. Daftar baru diambil saat lonceng dibuka.
//
//   <NotificationBell timeZone={user?.timezone} />
//
// Klik notifikasi: ditandai dibaca, lalu pindah ke halaman terkait (lihat notification-model.js) dan dropdown menutup.
// Menutup: klik di luar, Esc, atau klik lonceng lagi.

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { RiNotification3Line } from "react-icons/ri";
import Button from "../../button.jsx";
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  useUnreadCount,
} from "../../../features/user/notifications/hooks.js";
import {
  badgeText,
  getNotificationHref,
  relativeTime,
} from "./notification-model.js";
import HelpButton from "../help/help-button.jsx";

function Row({ item, timeZone, onOpen }) {
  const unread = !item.is_read;
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(item)}
        className={`flex w-full gap-3 px-4 py-3 text-left transition-colors hover:bg-secondary/5 ${
          unread ? "bg-accent/5" : ""
        }`}
      >
        <span
          aria-hidden="true"
          className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${unread ? "bg-accent" : "bg-transparent"}`}
        />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span
            className={`text-sm text-secondary ${unread ? "font-semibold" : "font-medium"}`}
          >
            {item.title}
            {unread && <span className="sr-only"> (belum dibaca)</span>}
          </span>
          {item.body && (
            <span className="text-sm text-secondary/70">{item.body}</span>
          )}
          <span className="text-xs text-secondary/50">
            {relativeTime(item.created_at, { timeZone })}
          </span>
        </span>
      </button>
    </li>
  );
}

export default function NotificationBell({
  timeZone = "Asia/Jakarta",
  className = "",
}) {
  const router = useRouter();
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const { data: unread } = useUnreadCount();
  const list = useNotifications({ unreadOnly, enabled: open });
  const { mutate: markRead } = useMarkNotificationRead();
  const { mutateAsync: markAll, isPending: markingAll } =
    useMarkAllNotificationsRead();

  // klik di luar / Esc menutup dropdown
  useEffect(() => {
    if (!open || helpOpen) return undefined;

    const onPointer = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target))
        setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, helpOpen]);

  const badge = badgeText(unread);
  const items = list.data?.pages.flatMap((p) => p.items) ?? [];
  const hasUnread = Boolean(unread && unread.count > 0);

  const handleOpenItem = (item) => {
    if (!item.is_read) markRead(item.id); // gagal menandai tidak boleh menghalangi navigasi
    const href = getNotificationHref(item);
    setOpen(false);
    if (href) router.push(href);
  };

  const handleMarkAll = async () => {
    if (markingAll) return;
    try {
      await markAll();
    } catch (err) {
      notify.error(normalizeApiError(err).message);
    }
  };

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={badge ? `Notifikasi, ${badge} belum dibaca` : "Notifikasi"}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="relative flex h-10 w-10 items-center justify-center rounded-full text-secondary transition-colors hover:bg-secondary/10"
      >
        <RiNotification3Line className="text-xl" aria-hidden="true" />
        {badge && (
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[11px] font-semibold leading-none text-white"
          >
            {badge}
          </span>
        )}
      </button>

      {/* HP: melebar dari tepi kiri ke tepi kanan layar (fixed, sisa 0.5rem), vertikalnya tetap tepat di bawah tombol
          (top dibiarkan auto = posisi normalnya). md ke atas: dropdown biasa yang menempel di kanan tombol. */}
      {open && (
        <div
          role="dialog"
          aria-label="Notifikasi"
          className="fixed inset-x-2 z-30 mt-2 flex max-h-[70vh] flex-col overflow-hidden rounded-2xl border border-secondary/15 bg-surface shadow-lg md:absolute md:inset-x-auto md:right-0 md:top-full md:w-96"
        >
          <div className="flex items-center justify-between gap-2 border-b border-secondary/10 px-4 py-3">
            <p className="font-semibold text-secondary">Notifikasi</p>
            <div className="flex shrink-0 items-center gap-2">
              <HelpButton
                path="/notifications"
                className="size-9 bg-primary p-0 [&>svg]:mr-0"
                onOpenChange={setHelpOpen}
              />
              <Button
                type="button"
                label={markingAll ? "Menandai..." : "Tandai semua dibaca"}
                disabled={!hasUnread || markingAll}
                onClick={handleMarkAll}
              />
            </div>
          </div>

          <div className="flex gap-2 border-b border-secondary/10 px-4 py-2 text-sm">
            {[
              { label: "Semua", value: false },
              { label: "Belum dibaca", value: true },
            ].map((tab) => (
              <button
                key={tab.label}
                type="button"
                aria-pressed={unreadOnly === tab.value}
                onClick={() => setUnreadOnly(tab.value)}
                className={`rounded-full px-3 py-1 ${
                  unreadOnly === tab.value
                    ? "bg-secondary/10 font-medium text-secondary"
                    : "text-secondary/70"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {list.isLoading ? (
              <div className="flex flex-col gap-2 p-4" aria-busy="true">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-14 animate-pulse rounded-xl bg-secondary/10"
                  />
                ))}
              </div>
            ) : list.isError && items.length === 0 ? (
              <div className="flex flex-col items-start gap-3 p-4">
                <p className="text-sm text-secondary/80">
                  {normalizeApiError(list.error).message}
                </p>
                <div className="w-full max-w-[160px]">
                  <Button
                    type="button"
                    label="Coba Lagi"
                    disabled={list.isFetching}
                    onClick={() => list.refetch()}
                  />
                </div>
              </div>
            ) : items.length === 0 ? (
              <p className="p-6 text-center text-sm text-secondary/60">
                {unreadOnly
                  ? "Tidak ada notifikasi yang belum dibaca."
                  : "Belum ada notifikasi."}
              </p>
            ) : (
              <ul className="divide-y divide-secondary/10">
                {items.map((item) => (
                  <Row
                    key={item.id}
                    item={item}
                    timeZone={timeZone}
                    onOpen={handleOpenItem}
                  />
                ))}
              </ul>
            )}

            {list.hasNextPage && (
              <div className="p-3">
                <Button
                  type="button"
                  secondary
                  label={
                    list.isFetchingNextPage ? "Memuat..." : "Muat lebih banyak"
                  }
                  disabled={list.isFetchingNextPage}
                  onClick={() => list.fetchNextPage()}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
