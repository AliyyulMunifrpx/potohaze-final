"use client";

// components/user/chat-message-panel.jsx
// Bagian "pesan" yang dipakai bersama oleh BookingChatModal dan CustomerChatModal:
// hasil render template -> peringatan "ada bagian yang belum bisa diisi" -> kotak pesan
// yang bisa diedit -> Salin / Buka WhatsApp.
//
//   <ChatMessagePanel
//     renderQuery={renderQuery}          // hasil useRender...ChatTemplate: data { text, missing, ... }
//     whatsapp={booking.whatsapp}
//     resetKey={`${templateId}:${paymentId}`}   // berubah -> kotak pesan diisi ulang dari hasil render
//     renderNotice={(data) => <p>...</p>}       // opsional: catatan tambahan di atas peringatan
//     missingHint="..."                          // opsional: ganti kalimat bantuan di peringatan
//   />
//
// Teks hasil render masuk ke kotak yang bisa diedit. Tergantung teksnya (bukan objeknya),
// jadi refetch yang hasilnya sama tidak menghapus editan.

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import QueryState from "../query-state.jsx";
import Button from "../button.jsx";
import { INPUT_CLASS } from "../editable-field.jsx";
import notify from "../../lib/notify.js";
import { whatsappUrl } from "../../lib/format.js";
import { describeMissing } from "../../features/user/chat-template/utils.js";

const DEFAULT_MISSING_HINT =
  "Placeholder-nya masih tertulis apa adanya di pesan. Isi datanya dulu atau hapus bagian itu dari pesan.";

export default function ChatMessagePanel({
  renderQuery,
  whatsapp,
  resetKey = "",
  renderNotice,
  missingHint = DEFAULT_MISSING_HINT,
}) {
  const textId = useId();
  const [text, setText] = useState("");

  useEffect(() => {
    if (renderQuery.data) setText(renderQuery.data.text);
  }, [renderQuery.data?.text, resetKey]);

  const waUrl = whatsappUrl(whatsapp, text);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      notify.success("Pesan disalin.");
    } catch {
      notify.error("Pesan tidak bisa disalin. Salin manual dari kotak pesan.");
    }
  };

  const handleOpenWhatsapp = () => {
    if (!waUrl) return;
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <QueryState
      isLoading={renderQuery.isLoading}
      data={renderQuery.data}
      onRetry={renderQuery.refetch}
      retrying={renderQuery.isFetching}
      message="Pesan tidak bisa disusun."
      skeleton={
        <div
          aria-busy="true"
          className="h-40 animate-pulse rounded-xl bg-secondary/10"
        />
      }
    >
      {(data) => {
        // Render tagihan klien belum tentu membawa `missing`, jadi dijaga
        const missing = data.missing ? describeMissing(data.missing) : [];

        return (
          <div className="flex flex-col gap-3">
            {renderNotice?.(data)}

            {missing.length > 0 && (
              <div
                role="alert"
                className="flex flex-col gap-1 rounded-lg border border-accent/40 bg-accent/10 p-3 text-sm"
              >
                <p className="font-medium">Ada bagian yang belum bisa diisi</p>
                <p className="text-xs text-secondary/70">{missingHint}</p>
                <ul className="mt-1 list-disc pl-5">
                  {missing.map((item) => (
                    <li key={item.id}>
                      {item.href ? (
                        <>
                          {item.text}{" "}
                          <Link
                            href={item.href}
                            className="text-accent underline"
                          >
                            Buka pengaturan
                          </Link>
                        </>
                      ) : (
                        item.text
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-col gap-1">
              <label htmlFor={textId} className="text-xs text-secondary/60">
                Pesan (bisa diedit sebelum dikirim)
              </label>
              <textarea
                id={textId}
                rows={8}
                value={text}
                onChange={(e) => setText(e.target.value)}
                className={`${INPUT_CLASS} resize-y`}
              />
            </div>

            {!whatsapp && (
              <p className="text-xs text-destructive">
                Klien ini belum punya nomor WhatsApp. Salin pesan dan kirim
                lewat cara lain.
              </p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button
                type="button"
                secondary
                label="Salin"
                className="bg-primary"
                disabled={!text}
                onClick={handleCopy}
              />
              <Button
                type="button"
                label={
                  missing.length > 0 ? "Tetap buka WhatsApp" : "Buka WhatsApp"
                }
                disabled={!waUrl || !text.trim()}
                onClick={handleOpenWhatsapp}
              />
            </div>
          </div>
        );
      }}
    </QueryState>
  );
}
