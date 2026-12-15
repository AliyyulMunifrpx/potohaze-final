"use client";

// Taruh sebagai components/help/help-button.jsx
// Tombol "?" di topbar. Muncul hanya kalau halaman yang sedang dibuka punya bantuan aktif
// (key-nya ada di GET /api/help). Pasang di TopbarActions: <HelpButton />.

import { useState } from "react";
import { usePathname } from "next/navigation";
import { IoHelpCircleOutline } from "react-icons/io5";
import Button from "../../button.jsx";
import HelpModal from "./help-modal.jsx";
import { getHelpEntry } from "../../../lib/help-keys.js";
import { useHelpPages } from "../../../features/user/help/hooks.js";

export default function HelpButton() {
  const pathname = usePathname();
  const entry = getHelpEntry(pathname);
  const { data } = useHelpPages();
  const [open, setOpen] = useState(false);

  // Gagal memuat daftar / halaman tanpa bantuan / halaman admin: tidak ada tombol.
  const page = entry ? (data ?? []).find((p) => p.key === entry.key) : null;
  if (!page) return null;

  return (
    <>
      <Button
        type="button"
        secondary
        aria-label={`Bantuan: ${page.title}`}
        Icon={IoHelpCircleOutline}
        className="size-10 bg-primary p-0 [&>svg]:mr-0"
        onClick={() => setOpen(true)}
      />
      <HelpModal
        open={open}
        onClose={() => setOpen(false)}
        helpKey={page.key}
        title={page.title}
      />
    </>
  );
}
