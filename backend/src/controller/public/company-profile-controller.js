import publicCompanyProfileService from "../../service/public/company-profile-service.js";

async function getBySlug(req, res, next) {
  try {
    const result = await publicCompanyProfileService.getBySlug(req.params.slug);
    // halaman publik: boleh di-cache sebentar (CDN / browser)
    res.set("Cache-Control", "no-store");
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

export default { getBySlug };
