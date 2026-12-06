import gallerySelectionService from "../../service/public/gallery-selection-service.js";

async function save(req, res, next) {
  try {
    const result = await gallerySelectionService.save(req.params.token, req.body);
    res.set("Cache-Control", "no-store");
    res.set("X-Robots-Tag", "noindex, nofollow");
    res.set("Referrer-Policy", "no-referrer");
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

export default { save };
