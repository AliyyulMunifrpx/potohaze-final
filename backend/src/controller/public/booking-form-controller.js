import service from "../../service/public/booking-form-service.js";

async function getForm(req, res, next) {
  try {
    const data = await service.getForm(req.params.slug);
    // jangan di-cache: paket / status PRO bisa berubah, dan form harus langsung mati saat PRO habis
    res.set("Cache-Control", "no-store");
    res.json({ data });
  } catch (e) {
    next(e);
  }
}

async function createRequest(req, res, next) {
  try {
    const data = await service.createRequest(req.params.slug, req.body, { ip: req.ip });
    res.status(201).json({ data });
  } catch (e) {
    next(e);
  }
}

export default { getForm, createRequest };
