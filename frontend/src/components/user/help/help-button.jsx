"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { IoHelp } from "react-icons/io5";
import Button from "../../button.jsx";
import HelpModal from "./help-modal.jsx";
import { getHelpEntry } from "../../../lib/help-keys.js";
import { useHelpPages } from "../../../features/user/help/hooks.js";

// path: opsional, untuk tempat yang tidak punya route sendiri (mis. "/notifications").
// onOpenChange: opsional, dipanggil true/false saat modal terbuka/tertutup.
export default function HelpButton({
  path,
  className = "size-10 bg-primary p-0 [&>svg]:mr-0",
  onOpenChange,
}) {
  const pathname = usePathname();
  const entry = getHelpEntry(path ?? pathname);
  const { data } = useHelpPages();
  const [open, setOpen] = useState(false);

  const page = entry ? (data ?? []).find((p) => p.key === entry.key) : null;
  const isOpen = open && Boolean(page);

  // Kabari induk (mis. lonceng). Cleanup memastikan status tidak nyangkut
  // kalau tombol hilang saat modal masih terbuka.
  useEffect(() => {
    onOpenChange?.(isOpen);
    return () => onOpenChange?.(false);
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!page) return null;

  return (
    <>
      <Button
        type="button"
        secondary
        aria-label={`Bantuan: ${page.title}`}
        Icon={IoHelp}
        className={className}
        onClick={() => setOpen(true)}
      />
      <HelpModal
        open={isOpen}
        onClose={() => setOpen(false)}
        helpKey={page.key}
        title={page.title}
      />
    </>
  );
}
