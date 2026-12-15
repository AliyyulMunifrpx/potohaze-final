"use client";

// Taruh sebagai components/public/booking-form/use-booking-request.js
// Logika form permintaan booking publik TANPA tampilan. Dipakai <BookingRequestForm /> (tampilan bawaan),
// dan bisa dipakai langsung kalau desain form-nya benar-benar custom:
//
//   const f = useBookingRequest({ slug, packages });
//   <input {...f.field("name")} />                  // name, id, value, onChange, aria-invalid
//   {f.errors.name && <p>{f.errors.name}</p>}
//   <select {...f.field("package_id")}> ... f.packageOptions ... </select>
//   <select {...f.field("client_source")}> ... f.sourceOptions ... </select>   // tahu dari mana (wajib)
//   {f.showSourceOther && <input {...f.field("client_source_other")} />}       // isian bebas kalau pilih "Lainnya"
//   <input {...f.honeypot} />                       // WAJIB ada (kolom jebakan anti-spam)
//   <TurnstileWidget {...f.captcha} />              // WAJIB ada
//   <button type="button" disabled={f.isSubmitting} onClick={f.submit}>Kirim</button>
//   f.formError (string), f.isSuccess, f.reset()

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { submitBookingRequest } from "../../../features/public/booking-form/api.js";
import {
  CLIENT_SOURCE_OPTIONS,
  EMPTY_VALUES,
  FIELD_ORDER,
  OTHER_SOURCE,
  browserTimeZone,
  buildPayload,
  mapSubmitError,
  validate,
} from "./booking-request-model.js";

const DEV_TOKEN = "dev-bypass"; // hanya dipakai di luar production kalau site key belum diisi (backend melewati captcha)

export function useBookingRequest({
  slug,
  packages = [],
  selectedPackageId,
  selectSignal,
  siteKey,
  onSuccess,
  sourceOptions = CLIENT_SOURCE_OPTIONS,
} = {}) {
  const key = siteKey ?? process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
  const isProd = process.env.NODE_ENV === "production";

  const [values, setValues] = useState(EMPTY_VALUES);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [status, setStatus] = useState("idle"); // idle | submitting | success
  const [closed, setClosed] = useState(false); // backend bilang form sudah tutup (404)
  const [resetSignal, setResetSignal] = useState(0);
  const token = useRef("");
  const busy = useRef(false);
  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;

  // Paket yang dipilih dari luar (mis. tombol "Pilih paket" di kartu paket).
  useEffect(() => {
    if (!selectedPackageId) return;
    if (!packages.some((p) => p.id === selectedPackageId)) return;
    setValues((v) =>
      v.package_id === selectedPackageId
        ? v
        : { ...v, package_id: selectedPackageId },
    );
    setErrors((e) => (e.package_id ? { ...e, package_id: undefined } : e));
  }, [selectedPackageId, selectSignal, packages]);

  const setValue = useCallback((name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((e) => (e[name] ? { ...e, [name]: undefined } : e));
  }, []);

  const field = useCallback(
    (name) => ({
      name,
      id: `booking-request-${name}`,
      value: values[name] ?? "",
      onChange: (e) => setValue(name, e.target.value),
      "aria-invalid": errors[name] ? true : undefined,
    }),
    [values, errors, setValue],
  );

  const honeypot = useMemo(
    () => ({
      name: "website",
      id: "booking-request-website",
      type: "text",
      tabIndex: -1,
      autoComplete: "off",
      "aria-hidden": true,
      value: values.website,
      onChange: (e) => setValues((v) => ({ ...v, website: e.target.value })),
      style: {
        position: "absolute",
        left: "-9999px",
        width: 1,
        height: 1,
        opacity: 0,
      },
    }),
    [values.website],
  );

  const captcha = useMemo(
    () => ({
      siteKey: key,
      resetSignal,
      onToken: (t) => {
        token.current = t;
      },
      onExpire: () => {
        token.current = "";
      },
      onError: () => {
        token.current = "";
        setFormError(
          "Verifikasi keamanan gagal dimuat. Muat ulang halaman lalu coba lagi.",
        );
      },
    }),
    [key, resetSignal],
  );

  const reset = useCallback(() => {
    setValues(EMPTY_VALUES);
    setErrors({});
    setFormError(null);
    setStatus("idle");
  }, []);

  const submit = useCallback(
    async (event) => {
      event?.preventDefault?.();
      if (busy.current || status === "submitting") return;

      const tz = browserTimeZone();
      const found = validate(values, { tz });
      if (Object.keys(found).length > 0) {
        setErrors(found);
        setFormError(null);
        const first = FIELD_ORDER.find((f) => found[f]);
        if (first && typeof document !== "undefined")
          document.getElementById(`booking-request-${first}`)?.focus();
        return;
      }

      let sendToken = token.current;
      if (!key) {
        if (isProd) {
          setFormError(
            "Form ini belum siap menerima permintaan. Hubungi studio langsung.",
          );
          return;
        }
        sendToken = DEV_TOKEN;
      } else if (!sendToken) {
        setFormError("Selesaikan verifikasi keamanan dulu, lalu kirim lagi.");
        return;
      }

      busy.current = true;
      setStatus("submitting");
      setFormError(null);
      setErrors({});
      try {
        await submitBookingRequest(slug, buildPayload(values, sendToken, tz));
        setValues(EMPTY_VALUES);
        setStatus("success");
        onSuccessRef.current?.();
      } catch (err) {
        const info = mapSubmitError(err);
        setErrors(info.fieldErrors);
        const fieldWithError = FIELD_ORDER.find((f) => info.fieldErrors[f]);
        // Error milik satu kolom ditampilkan di kolom itu saja (tidak dobel di kotak umum), dan kolomnya difokuskan.
        setFormError(fieldWithError ? null : info.message);
        if (fieldWithError && typeof document !== "undefined") {
          document.getElementById(`booking-request-${fieldWithError}`)?.focus();
        }
        if (info.kind === "closed") setClosed(true);
        setStatus("idle");
      } finally {
        // Token sekali pakai: apa pun hasilnya, minta yang baru.
        token.current = "";
        setResetSignal((n) => n + 1);
        busy.current = false;
      }
    },
    [values, slug, key, isProd, status],
  );

  const packageOptions = useMemo(
    () =>
      packages.map((p) => ({
        value: p.id,
        label: p.name,
        price: p.price,
        tag: p.tag ?? null,
        items: p.items ?? [],
      })),
    [packages],
  );
  const selectedPackage = useMemo(
    () => packageOptions.find((p) => p.value === values.package_id) ?? null,
    [packageOptions, values.package_id],
  );

  return {
    values,
    errors,
    formError,
    field,
    setValue,
    honeypot,
    captcha,
    submit,
    reset,
    packageOptions,
    selectedPackage,
    sourceOptions,
    showSourceOther: values.client_source === OTHER_SOURCE,
    isSubmitting: status === "submitting",
    isSuccess: status === "success",
    isClosed: closed,
  };
}
