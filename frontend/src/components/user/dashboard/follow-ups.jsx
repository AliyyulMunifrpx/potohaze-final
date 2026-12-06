import { formatDate, whatsappUrl } from "../../../lib/format.js";
import ListRow, { RowList } from "./list-row.jsx";

const hLabel = (days) => (days <= 0 ? "Hari H" : `H-${days}`);

export default function FollowUps({ followUps, timeZone, limit = 3 }) {
  const items = followUps.items;

  return (
    <RowList
      isEmpty={items.length === 0}
      emptyText="Tidak ada follow up hari ini"
    >
      {items.map((item, i) => {
        const date = formatDate(item.start_at, timeZone);
        const wa = whatsappUrl(
          item.whatsapp,
          `Halo ${item.name}, mengingatkan sesi pemotretan kita pada ${date} di ${item.location}.`,
        );

        return (
          <ListRow
            key={item.booking_id}
            href={`/booking/${item.booking_id}`}
            number={i + 1}
            first={i === 0}
            title={item.name + ` (${item.status})`}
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
              </>
            }
          />
        );
      })}
    </RowList>
  );
}
