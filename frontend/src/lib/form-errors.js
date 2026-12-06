import { normalizeApiError } from "./api/errors.js";

// Form menampilkan err.message di bawah form dan err.fieldErrors di tiap field.
// Kalau pesan yang sama tampil dua kali (di field dan di bawah form) terasa
// berisik, jadi saat error dipetakan ke field, pesan form dibuat singkat.
const CHECK_ABOVE = "Periksa kembali isian di atas.";

// Error yang menandai satu field: fieldError("email", "Email sudah terdaftar.")
export function fieldError(field, message) {
  const error = new Error(CHECK_ABOVE);
  error.fieldErrors = { [field]: message };
  return error;
}

/*
  Ubah error dari mutation jadi Error yang dipahami Form. Lempar dari onSubmit:

    try {
      await mutateAsync(...);
    } catch (e) {
      throw toFormError(e, {
        EMAIL_ALREADY_EXIST: { field: "email" },
        INCORRECT_EMAIL_OR_PASSWORD: { field: "current_password", message: "Kata sandi lama salah." },
      });
    }

  Kode yang tidak ada di peta menjadi pesan form biasa (dari normalizeApiError).
*/
export function toFormError(error, fieldByCode = {}) {
  const apiError = normalizeApiError(error);

  if (apiError.code && Object.hasOwn(fieldByCode, apiError.code)) {
    const target = fieldByCode[apiError.code];
    return fieldError(target.field, target.message ?? apiError.message);
  }

  return new Error(apiError.message);
}
