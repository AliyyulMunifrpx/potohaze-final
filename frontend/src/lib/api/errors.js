import {
  DEFAULT_ERROR_MESSAGE,
  getErrorMessage,
  getValidationMessage,
} from "./error-messages";

export function normalizeApiError(error) {
  const response = error?.response;
  const body = response?.data;
  const errors = body?.errors;

  const code =
    typeof errors === "string" && /^[A-Z][A-Z_]+$/.test(errors)
      ? errors
      : errors?.code || body?.code || null;

  const backendMessage =
    typeof errors === "string"
      ? errors
      : errors?.message || errors?.detail || body?.message || null;

  // details ada di body.details (kasus limit) atau di dalam errors (format lama)
  const details =
    body?.details ??
    (typeof errors === "object" && errors !== null
      ? (errors.details ?? errors.detail ?? null)
      : null);

  const known = getErrorMessage(code, null, details);

  const message =
    known !== DEFAULT_ERROR_MESSAGE
      ? known
      : getValidationMessage(backendMessage) ||
        backendMessage ||
        error?.message ||
        DEFAULT_ERROR_MESSAGE;

  return {
    code,
    message,
    status: response?.status ?? null,
    details,
    detail: details, // alias biar kode lama yang baca `.detail` tetap jalan
  };
}
