import { prisma } from "../../lib/database.js";
import { syncUser } from "../../lib/sync-user.js";
import { supabase, createAuthClient } from "../../application/supabase.js";
import { validate } from "../../validation/validation.js";
import { ResponseError } from "../../error/response-error.js";
import { verifyEmailValidation } from "../../validation/auth/verify-email-validation.js";

function toSession(session) {
  return {
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    expires_in: session.expires_in,
    expires_at: session.expires_at,
    token_type: session.token_type,
  };
}

// Verifikasi email lewat token_hash dari link, dilakukan di server supaya session
// masuk cookie httpOnly (bukan localStorage di browser). Sukses = langsung login.
async function verify(params) {
  const req = validate(verifyEmailValidation, params);

  const { data, error } = await createAuthClient().auth.verifyOtp({
    token_hash: req.token_hash,
    type: "email",
  });
  if (error || !data?.session || !data?.user) {
    // kedaluwarsa / sudah dipakai / salah: jawabannya sama
    throw error?.status >= 500
      ? new ResponseError(502, "AUTH_PROVIDER_ERROR")
      : new ResponseError(400, "VERIFICATION_LINK_INVALID");
  }

  const reject = async (status, code) => {
    try {
      await supabase.auth.admin.signOut(data.session.access_token, "local");
    } catch {
      // best effort; cookie nggak dikirim ke client
    }
    throw new ResponseError(status, code);
  };

  if (!data.user.email_confirmed_at) await reject(403, "EMAIL_NOT_VERIFIED");

  const user = await syncUser(data.user);
  if (!user.is_active) await reject(403, "ACCOUNT_DISABLED");

  await prisma.user.update({
    where: { id: user.id },
    data: { last_login_at: new Date() },
  });

  return { user, session: toSession(data.session) };
}

export default { verify };
