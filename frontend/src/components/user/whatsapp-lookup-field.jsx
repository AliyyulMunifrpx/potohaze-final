"use client";

import { useEffect, useRef, useState } from "react";
import Input from "../input-field.jsx"; // sesuaikan path
import notify from "../../lib/notify.js";
import { normalizeWhatsapp } from "../../lib/format.js";
import { normalizeApiError } from "../../lib/api/errors.js";
import { validateWhatsapp } from "../../lib/validate.js";
import { useCustomerByWhatsapp } from "../../features/user/customer/hooks.js";

const MIN_DIGITS = 9; // jangan mencari saat nomor baru diketik setengah
const DELAY = 400;

/*
  Dipakai lewat `render` di field Form:
  render: ({ value, error, onChange }) => (
    <WhatsappLookupField value={value} error={error} onChange={onChange} onLookup={setLookup} />
  )

  `onLookup({ customer, searching })` dipanggil tiap hasil pencarian berubah.
  customer = klien dengan nomor itu, atau null kalau tidak ada.
*/
export default function WhatsappLookupField({
  value,
  error,
  onChange,
  onLookup,
}) {
  const normalized = normalizeWhatsapp(value);
  const target =
    normalized.length >= MIN_DIGITS && validateWhatsapp(value) === ""
      ? normalized
      : "";

  // Cari setelah berhenti mengetik, bukan di tiap ketikan
  const [debounced, setDebounced] = useState("");
  useEffect(() => {
    if (!target) {
      setDebounced("");
      return;
    }
    const timer = setTimeout(() => setDebounced(target), DELAY);
    return () => clearTimeout(timer);
  }, [target]);

  const {
    data,
    isFetching,
    error: lookupError,
  } = useCustomerByWhatsapp(debounced);

  // Hasil hanya dianggap berlaku kalau untuk nomor yang sedang diketik
  // (kalau tidak, bisa terbawa hasil nomor sebelumnya).
  const settled = debounced === target;
  const customer = target && settled ? (data ?? null) : null;
  const searching = Boolean(target) && (!settled || isFetching);

  const onLookupRef = useRef(onLookup);
  useEffect(() => {
    onLookupRef.current = onLookup;
  });
  useEffect(() => {
    onLookupRef.current?.({ customer, searching });
  }, [customer, searching]);

  useEffect(() => {
    if (!lookupError) return;
    const apiError = normalizeApiError(lookupError);
    notify.error(apiError.message);
  }, [lookupError]);

  return (
    <Input
      type="tel"
      name="whatsapp"
      autoComplete="tel"
      placeholder="0812-3456-7890"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={error ? "border-destructive" : ""}
    />
  );
}
