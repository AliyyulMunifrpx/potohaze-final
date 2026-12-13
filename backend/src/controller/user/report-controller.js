import reportService from "../../service/user/report-service.js";

async function get(req, res, next) {
  try {
    const result = await reportService.get(req.user, req.query);
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

export default { get };
