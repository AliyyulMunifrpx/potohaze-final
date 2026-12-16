"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { RiVipCrownFill } from "react-icons/ri";
import { IoAdd } from "react-icons/io5";
import Button from "../button.jsx";
import BookingModal from "./booking-modal.jsx";
import CustomerModal from "./customer-modal.jsx";
import ChecklistModal from "./checklist-modal.jsx";
import AdditionalCostModal from "./additional-cost-modal.jsx";
import ModalTemplateModal from "./modal-template-modal.jsx";
import WorkflowModal from "./workflow-modal.jsx";
import { getPage } from "./page-config.js";
import ChatTemplateFormModal from "./chat-template-form-modal.jsx";
import PackageModal from "./packages/package-modal.jsx"; // BARU
import HelpButton from "./help/help-button.jsx";

export default function TopbarActions({ user, compact = false }) {
  const pathname = usePathname();
  const page = getPage(pathname);
  const [openAction, setOpenAction] = useState(null);
  const closeAction = () => setOpenAction(null);
  const router = useRouter();
  const proLabel = user.plan === "NONE" ? "Beli Pro" : "Akun Pro";

  return (
    <>
      <Button
        type="button"
        label={compact ? undefined : proLabel}
        aria-label={proLabel}
        Icon={RiVipCrownFill}
        href={"/pricing"}
        className={
          compact ? "size-10 p-0 [&>svg]:mr-0" : "rounded-md border-none py-2"
        }
      />

      {page?.action && (
        <Button
          type="button"
          secondary
          label={compact ? undefined : `+ ${page.action.label}`}
          aria-label={`Tambah ${page.action.label}`}
          Icon={compact ? IoAdd : undefined}
          className={
            compact
              ? "size-10 bg-primary p-0 [&>svg]:mr-0"
              : "rounded-md border-none bg-primary"
          }
          onClick={() =>
            page.action.href
              ? router.push(page.action.href)
              : setOpenAction(page.action.key)
          }
        />
      )}
      <BookingModal
        open={openAction === "booking"}
        onClose={closeAction}
        user={user}
      />
      <CustomerModal open={openAction === "customer"} onClose={closeAction} />
      <ChecklistModal open={openAction === "checklist"} onClose={closeAction} />
      <AdditionalCostModal
        open={openAction === "additional-cost"}
        onClose={closeAction}
      />
      <ModalTemplateModal
        open={openAction === "modal-template"}
        onClose={closeAction}
      />
      <WorkflowModal open={openAction === "workflow"} onClose={closeAction} />
      <ChatTemplateFormModal
        open={openAction === "chat-template"}
        onClose={closeAction}
      />
      <PackageModal open={openAction === "package"} onClose={closeAction} />
    </>
  );
}
