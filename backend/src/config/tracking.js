import crypto from "node:crypto";

// 24 byte acak = 192 bit, base64url = 32 karakter. Nggak bisa ditebak / di-brute-force.
export const TRACKING_TOKEN_BYTES = 24;
export const TRACKING_TOKEN_RE = /^[A-Za-z0-9_-]{32}$/;

export const generateTrackingToken = () =>
  crypto.randomBytes(TRACKING_TOKEN_BYTES).toString("base64url");

// Kalau true: link tracking mati (404) saat trial / langganan fotografer habis.
// Default false: klien tetap bisa cek progres foto yang sudah dibayar, walau langganan fotografer lewat.
export const PUBLIC_TRACKING_REQUIRES_ACTIVE_PLAN = false;
