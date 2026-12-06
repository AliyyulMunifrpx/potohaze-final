import adminStatsService from "../../service/admin/stats-service.js";

async function getStats(req, res, next) {
  try {
    const result = await adminStatsService.getStats();
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}
export default { getStats };
