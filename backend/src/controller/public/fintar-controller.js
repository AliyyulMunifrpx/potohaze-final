import fintarService from "../../service/public/fintar-service.js";
import { ResponseError } from "../../error/response-error.js";

// Signature dihitung atas body MENTAH. Body mentah datang dari salah satu dari dua jalur (lihat INSTALL):
//   - route memakai express.raw()                          -> req.body berupa Buffer
//   - express.json({ verify }) global menyimpan req.rawBody -> req.rawBody berupa Buffer
// Dua-duanya nggak ada = salah pasang: gagal keras (500), bukan melewatkan verifikasi.
async function webhook(req, res, next) {
  try {
    const rawBody = Buffer.isBuffer(req.body) ? req.body : req.rawBody;
    if (!Buffer.isBuffer(rawBody)) throw new ResponseError(500, "RAW_BODY_MISSING");
    const data = await fintarService.handleWebhook({ rawBody, signature: req.get("Fintar-Signature-V1") });
    res.status(200).json({ data });
  } catch (e) {
    next(e);
  }
}

export default { webhook };
