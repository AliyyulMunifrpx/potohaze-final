import calendarService from "../../service/user/calendar-service.js";

async function get(req, res, next) {
  try {
    const result = await calendarService.get(req.user, req.query);
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

export default {
  get,
};
