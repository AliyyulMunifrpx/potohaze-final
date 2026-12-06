import emailChangeService from "../../service/auth/email-change-service.js";

async function confirm(req, res, next) {
  try {
    const result = await emailChangeService.confirm({ token_hash: req.body?.token_hash });
    res.set("Cache-Control", "no-store");
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

export default { confirm };
