"use client";

import {
  useRenderChatTemplate,
  useRenderCustomerChatTemplate,
} from "../../../features/user/chat-template/hooks.js";
import { formatRupiah, whatsappUrl } from "../../../lib/format.js";

export default function PaymentReminderButton({ row, templateId }) {
  const { data, isLoading } = useRenderCustomerChatTemplate(
    row?.customer_id, // ASUMSI: item unpaid_clients punya booking_id
    templateId,
    null,
  );
  console.log(row);
  console.log(data);
  // Fallback ke teks lama kalau template belum ada / belum ke-render
  const message =
    data?.text ??
    (templateId
      ? null
      : `Halo ${row.name}, mengingatkan sisa pembayaran sebesar ${formatRupiah(row.receivable)}.`);

  const wa = message ? whatsappUrl(row.whatsapp, message) : null;

  if (isLoading) {
    return <span className="text-xs text-secondary/50">Menyiapkan...</span>;
  }

  return wa ? (
    <a
      href={wa}
      target="_blank"
      rel="noopener noreferrer"
      className="rounded-full bg-accent px-3 py-1 text-primary transition-colors duration-150 hover:bg-accent/90"
    >
      Chat
    </a>
  ) : (
    <span className="text-secondary/40">-</span>
  );
}
