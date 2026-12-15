"use client";

// Taruh sebagai components/help/help-modal.jsx
// Modal isi bantuan satu halaman. Isi dimuat saat modal dibuka (GET /api/help/:key) dan di-cache.
//   <HelpModal open onClose helpKey="dashboard" title="Dashboard" />

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import ResponsiveModal from "../../responsive-modal.jsx";
import Button from "../../button.jsx";
import HelpBlocksView from "../../help/help-blocks-view.jsx";
import { normalizeApiError } from "../../../lib/api/errors.js";
import { formatDate } from "../../../lib/format.js";
import { useMe } from "../../../features/auth/hooks.js";
import { useHelpPage } from "../../../features/user/help/hooks.js";

function Body({ helpKey, onClose }) {
  const queryClient = useQueryClient();
  const { data: me } = useMe();
  const timeZone = me?.timezone ?? "Asia/Jakarta";
  const { data, isLoading, isFetching, error, refetch } = useHelpPage(helpKey);

  const notFound = error?.response?.status === 404;

  // Bantuan sudah dinonaktifkan / dihapus admin: muat ulang daftar supaya tombol "?" hilang.
  useEffect(() => {
    if (notFound) queryClient.invalidateQueries({ queryKey: ["help-pages"] });
  }, [notFound, queryClient]);

  if (isLoading) {
    return (
      <div className="flex flex-col gap-3" aria-busy="true">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="h-6 animate-pulse rounded-xl bg-secondary/10"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p className="text-secondary/80">
          {notFound
            ? "Bantuan belum tersedia untuk halaman ini."
            : normalizeApiError(error).message}
        </p>
        {!notFound && (
          <div className="w-full max-w-[180px]">
            <Button
              type="button"
              label="Coba Lagi"
              disabled={isFetching}
              onClick={() => refetch()}
            />
          </div>
        )}
      </div>
    );
  }

  const page = data;
  return (
    <div className="flex flex-col gap-4">
      <HelpBlocksView blocks={page?.blocks ?? []} />
      {page?.updated_at && (
        <p className="text-xs text-secondary/50">
          Diperbarui {formatDate(page.updated_at, timeZone)}
        </p>
      )}
      <div className="max-w-[160px] pt-2">
        <Button type="button" secondary label="Tutup" onClick={onClose} />
      </div>
    </div>
  );
}

export default function HelpModal({ open, onClose, helpKey, title }) {
  return (
    <ResponsiveModal open={open} onClose={onClose} title={title || "Bantuan"}>
      {/* dirender hanya saat terbuka: isi baru diambil ketika modal dibuka */}
      {open && <Body helpKey={helpKey} onClose={onClose} />}
    </ResponsiveModal>
  );
}
