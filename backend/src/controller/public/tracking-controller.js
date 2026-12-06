import publicTrackingService from "../../service/public/tracking-service.js";

async function getByToken(req, res, next) {
  try {
    const result = await publicTrackingService.getByToken(req.params.token);
    // data klien + progres yang berubah: jangan di-cache, jangan diindeks, jangan bocorkan token lewat Referer
    res.set("Cache-Control", "no-store");
    res.set("X-Robots-Tag", "noindex, nofollow");
    res.set("Referrer-Policy", "no-referrer");
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

export default { getByToken };
