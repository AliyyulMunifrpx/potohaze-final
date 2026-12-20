import api from "../../lib/api/client.js";

export async function registerUser(payload) {
  const response = await api.post("/auth/register", payload);
  return response.data.data;
}
// features/auth/api.js
export async function resendVerification(payload) {
  const response = await api.post("/auth/resend-verification", payload);
  return response.data.data;
}
export async function verifyEmail(tokenHash) {
  const res = await api.post("/auth/verify-email", {
    token_hash: tokenHash,
  });
  return res.data.data;
}
export async function login({ email, password }) {
  const res = await api.post("/auth/login", { email, password });
  return res.data.data.user;
}
export async function fetchGoogleNonce() {
  const res = await api.post("/auth/google/nonce");
  return res.data.data.nonce; // hash, bukan nonce mentah
}

export async function googleLogin({ credential }) {
  const res = await api.post("/auth/google", { credential });
  return res.data.data.user;
}
export async function forgotPassword({ email, captcha_token }) {
  const res = await api.post("/auth/forgot-password", { email, captcha_token });
  return res.data.data; // { message }
}

export async function resetPassword({ token_hash, password }) {
  const res = await api.post("/auth/reset-password", { token_hash, password });
  return res.data.data; // { message }
}
export async function logout() {
  const res = await api.post("/auth/logout");
  return res.data.data; // { message }
}
export async function fetchMe() {
  const res = await api.get("/users/me");
  return res.data.data;
}
