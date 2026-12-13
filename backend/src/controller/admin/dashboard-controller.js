import dashboardService from "../../service/admin/dashboard-service.js";

async function get(req, res, next) {
  try {
    const result = await dashboardService.get(req.user, req.query);
    res.set("Cache-Control", "no-store");
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

export default { get };
