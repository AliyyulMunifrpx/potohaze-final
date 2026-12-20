"use client";

// components/user/customer-chat-modal.jsx
// Pratinjau pesan tagih hutang ke klien sebelum dibuka di WhatsApp. Template-nya tetap
// (chatId dari pengaturan), jadi tidak ada pemilih template seperti di BookingChatModal.
//
//   <CustomerChatModal open onClose customer={customer} chatId={chatId} />

import ResponsiveModal from "../responsive-modal.jsx";
import ChatMessagePanel from "./chat-message-panel.jsx";
import { useRenderCustomerChatTemplate } from "../../features/user/chat-template/hooks.js";

// Tagihan klien menggabungkan semua booking yang belum lunas, jadi placeholder khusus satu
// sesi atau satu pembayaran (tanggal, jam, lokasi, paket, dp, nota, dst) memang tidak
// terisi di sini dan tidak bisa diisi dengan melengkapi data.
const COLLECT_MISSING_HINT =
  "Placeholder-nya masih tertulis apa adanya di pesan. Placeholder khusus satu booking (tanggal, jam, lokasi, paket, nota, dst) tidak terisi di tagih klien karena tagihannya gabungan semua booking. Hapus bagian itu atau pakai template lain.";

export default function CustomerChatModal({ open, onClose, customer, chatId }) {
  // id null = query tidak aktif, jadi pesan baru disusun saat modal dibuka
  const renderQuery = useRenderCustomerChatTemplate(
    open ? customer?.id : null,
    open ? chatId : null,
  );

  if (!customer) return null;

  return (
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title={`Tagih Hutang ke ${customer.name}`}
      size="lg"
    >
      {open && (
        <ChatMessagePanel
          renderQuery={renderQuery}
          whatsapp={customer.whatsapp}
          resetKey={`${customer.id}:${chatId}`}
          missingHint={COLLECT_MISSING_HINT}
        />
      )}
    </ResponsiveModal>
  );
}
