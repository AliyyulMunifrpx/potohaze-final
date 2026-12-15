"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import ResponsiveModal from "../responsive-modal.jsx";
import QueryState from "../query-state.jsx";
import Button from "../button.jsx";
import { INPUT_CLASS } from "../editable-field.jsx";
import notify from "../../lib/notify.js";
import { formatRupiah, whatsappUrl } from "../../lib/format.js";
import {
  useChatTemplates,
  useRenderChatTemplate,
} from "../../features/user/chat-template/hooks.js";
import { useBookingPayments } from "../../features/user/booking/hooks.js";
import {
  KIND_LABELS,
  kindLabel,
  describeMissing,
} from "../../features/user/chat-template/utils.js";

const PAYMENT_TYPE = { DP: "DP", INSTALLMENT: "Cicilan", FULL: "Pelunasan" };

// Placeholder nota: template yang memakainya bisa diarahkan ke pembayaran tertentu
const NOTA_PLACEHOLDER =
  /\{(no_nota|judul_nota|label_bayar|catatan_nota|jam_nota)\}/;

export default function BookingChatModal({ open, onClose, booking }) {
  const bookingId = open ? booking?.id : null;

  const templatesQuery = useChatTemplates({}, { enabled: open });
  const paymentsQuery = useBookingPayments(bookingId);

  const [templateId, setTemplateId] = useState("");
  const [paymentId, setPaymentId] = useState("");
  const [text, setText] = useState("");
  const [kindFilter, setKindFilter] = useState("");

  const paymentSelectId = useId();
  const textId = useId();

  const renderQuery = useRenderChatTemplate(
    bookingId,
    templateId,
    paymentId || null,
  );

  // Buka ulang = mulai dari awal
  useEffect(() => {
    if (!open) return;
    setTemplateId("");
    setPaymentId("");
    setText("");
    setKindFilter("");
  }, [open, booking?.id]);

  // Teks hasil render masuk ke kotak yang bisa diedit. Tergantung teksnya
  // (bukan objeknya), jadi refetch yang hasilnya sama tidak menghapus editan.
  useEffect(() => {
    if (renderQuery.data) setText(renderQuery.data.text);
  }, [renderQuery.data?.text, templateId, paymentId]);

  if (!booking) return null;

  // Template milik user yang nonaktif ikut di list, tapi tidak untuk dikirim
  const templates = (templatesQuery.data ?? []).filter(
    (template) => template.is_active !== false,
  );
  const selected = templates.find((t) => t.id === templateId) ?? null;

  // Jenis yang benar-benar ada, urut seperti KIND_LABELS (jenis baru dari server di akhir)
  const kindOrder = Object.keys(KIND_LABELS);
  const kinds = [...new Set(templates.map((t) => t.kind))].sort(
    (a, b) =>
      (kindOrder.indexOf(a) + 1 || 99) - (kindOrder.indexOf(b) + 1 || 99),
  );
  const visibleTemplates = kindFilter
    ? templates.filter((t) => t.kind === kindFilter)
    : templates;

  const handleKindFilter = (kind) => {
    setKindFilter(kind);

    // Template yang terpilih tidak ikut jenis baru -> kosongkan pilihan
    if (selected && kind && selected.kind !== kind) {
      setTemplateId("");
      setPaymentId("");
      setText("");
    }
  };
  const payments = paymentsQuery.data?.payments ?? [];

  const usesNota =
    selected &&
    (selected.kind === "SEND_INVOICE" ||
      NOTA_PLACEHOLDER.test(selected.body ?? ""));
  const showPaymentSelect = usesNota && payments.length > 0;

  const waUrl = whatsappUrl(booking.whatsapp, text);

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
    <ResponsiveModal
      open={open}
      onClose={onClose}
      title={`Kirim Chat ke ${booking.name}`}
      size="lg"
    >
      <div className="flex flex-col gap-4">
        <QueryState
          isLoading={templatesQuery.isLoading}
          data={templatesQuery.data}
          onRetry={templatesQuery.refetch}
          retrying={templatesQuery.isFetching}
          message="Daftar template tidak bisa dimuat."
        >
          {() =>
            templates.length === 0 ? (
              <p className="py-6 text-center text-secondary/70">
                Belum ada template aktif.{" "}
                <Link href="/chat-template" className="text-accent underline">
                  Buat template
                </Link>
              </p>
            ) : (
              <div className="flex flex-col gap-1.5">
                <span className="text-xs text-secondary/60">
                  Pilih template
                </span>

                {kinds.length > 1 && (
                  <div
                    role="group"
                    aria-label="Filter jenis template"
                    className="flex flex-wrap gap-1.5"
                  >
                    {["", ...kinds].map((kind) => (
                      <button
                        key={kind || "all"}
                        type="button"
                        aria-pressed={kindFilter === kind}
                        onClick={() => handleKindFilter(kind)}
                        className={`cursor-pointer rounded-full px-3 py-1 text-xs transition-colors ${
                          kindFilter === kind
                            ? "bg-accent text-primary"
                            : "bg-surface text-secondary/70 hover:text-secondary"
                        }`}
                      >
                        {kind ? kindLabel(kind) : "Semua"}
                      </button>
                    ))}
                  </div>
                )}

                <ul
                  role="radiogroup"
                  aria-label="Template chat"
                  className="flex max-h-48 flex-col gap-1 overflow-y-auto"
                >
                  {visibleTemplates.map((template) => {
                    const isSelected = template.id === templateId;

                    return (
                      <li key={template.id}>
                        <button
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          onClick={() => {
                            setTemplateId(template.id);
                            setPaymentId("");
                          }}
                          className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                            isSelected
                              ? "border-accent bg-accent/10"
                              : "border-secondary/15 hover:bg-secondary/[0.06]"
                          }`}
                        >
                          <span className="min-w-0 truncate font-medium">
                            {template.name}
                          </span>
                          <span className="shrink-0 text-xs text-secondary/60">
                            {kindLabel(template.kind)}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )
          }
        </QueryState>

        {showPaymentSelect && (
          <div className="flex flex-col gap-1">
            <label
              htmlFor={paymentSelectId}
              className="text-xs text-secondary/60"
            >
              Nota untuk pembayaran
            </label>

            <select
              id={paymentSelectId}
              value={paymentId}
              onChange={(e) => setPaymentId(e.target.value)}
              className={`${INPUT_CLASS} cursor-pointer`}
            >
              <option value="">Pembayaran terakhir</option>
              {payments.map((payment) => (
                <option key={payment.id} value={payment.id}>
                  {`${payment.payment_no} - ${PAYMENT_TYPE[payment.type] ?? payment.type} - ${formatRupiah(payment.paid)}`}
                </option>
              ))}
            </select>
          </div>
        )}

        {templateId && (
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
              const missing = describeMissing(data.missing);

              return (
                <div className="flex flex-col gap-3">
                  {selected?.kind === "DP_REQUEST" &&
                    data.dp?.dp_is_paid_off && (
                      <p className="rounded-lg border border-secondary/15 bg-surface p-3 text-sm">
                        DP booking ini sudah lunas, jadi pesan minta DP mungkin
                        tidak perlu dikirim.
                      </p>
                    )}

                  {missing.length > 0 && (
                    <div
                      role="alert"
                      className="flex flex-col gap-1 rounded-lg border border-accent/40 bg-accent/10 p-3 text-sm"
                    >
                      <p className="font-medium">
                        Ada bagian yang belum bisa diisi
                      </p>
                      <p className="text-xs text-secondary/70">
                        Placeholder-nya masih tertulis apa adanya di pesan. Isi
                        datanya dulu atau hapus bagian itu dari pesan.
                      </p>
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
                    <label
                      htmlFor={textId}
                      className="text-xs text-secondary/60"
                    >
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

                  {!booking.whatsapp && (
                    <p className="text-xs text-destructive">
                      Klien ini belum punya nomor WhatsApp. Salin pesan dan
                      kirim lewat cara lain.
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <Button
                      type="button"
                      secondary
                      label="Salin"
                      disabled={!text}
                      onClick={handleCopy}
                    />
                    <Button
                      type="button"
                      label={
                        missing.length > 0
                          ? "Tetap buka WhatsApp"
                          : "Buka WhatsApp"
                      }
                      disabled={!waUrl || !text.trim()}
                      onClick={handleOpenWhatsapp}
                    />
                  </div>
                </div>
              );
            }}
          </QueryState>
        )}
      </div>
    </ResponsiveModal>
  );
}
