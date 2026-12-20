"use client";

import {
  useChatTemplates,
  useRenderChatTemplate,
} from "../../../features/user/chat-template/hooks.js";
import { formatDate, whatsappUrl } from "../../../lib/format.js";
import ListRow, { RowList } from "./list-row.jsx";

const hLabel = (days) => (days <= 0 ? "Hari H" : `H-${days}`);

function FollowUpItem({ item, index, timeZone, templateId }) {
  const { data, isLoading } = useRenderChatTemplate(
    item.booking_id,
    templateId,
    null,
  );

  const date = formatDate(item.start_at, timeZone);

  // SESUAIKAN properti ini dengan response renderChatTemplate di api.js
  const message = data?.text;

  const defaultMessage = `Halo!

Kami ingin menindaklanjuti komunikasi sebelumnya. Apakah ada perkembangan atau hal yang ingin didiskusikan lebih lanjut?

Jangan ragu untuk menghubungi kami apabila ada yang ingin ditanyakan. Kami siap membantu.

Terima kasih! 😊`;

  const wa = whatsappUrl(item.whatsapp, message?.trim() || defaultMessage);

  return (
    <ListRow
      key={item.booking_id}
      href={`/booking/${item.booking_id}`}
      number={index + 1}
      first={index === 0}
      title={`${item.name} (${item.status})`}
      subtitle={`sesi potret • ${date} • ${item.location}`}
      trailing={
        <>
          <p className="whitespace-nowrap text-2xl font-bold text-secondary">
            {hLabel(item.days_before)}
          </p>

          {wa && (
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className="pointer-events-auto rounded-full bg-accent px-3 py-1 text-sm font-medium text-primary transition-colors duration-150 hover:bg-accent/90"
            >
              Chat
            </a>
          )}

          {isLoading && (
            <span className="text-xs text-secondary/50">Menyiapkan...</span>
          )}
        </>
      }
    />
  );
}

export default function FollowUps({ followUps, timeZone, limit = 5 }) {
  const items = followUps?.items ?? [];

  const { data } = useChatTemplates();

  const messageId = data?.find(
    (item) => item.kind === "FOLLOW_UP" && item.is_active,
  )?.id;

  return (
    <RowList
      isEmpty={items.length === 0}
      emptyText="Tidak ada follow up hari ini"
    >
      {items.slice(0, limit).map((item, index) => (
        <FollowUpItem
          key={item.booking_id}
          item={item}
          index={index}
          timeZone={timeZone}
          templateId={messageId}
        />
      ))}
    </RowList>
  );
}
