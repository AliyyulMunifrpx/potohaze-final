import verifyEmailService from "../../service/auth/verify-email-service.js";
import { setAuthCookies } from "../../lib/auth-cookies.js";

async function verify(req, res, next) {
  try {
    const { user, session } = await verifyEmailService.verify({
      token_hash: req.body?.token_hash,
    });
    setAuthCookies(res, session);
    res.set("Cache-Control", "no-store");
    res.json({ data: { user } });
  } catch (e) {
    next(e);
  }
}

export default { verify };
