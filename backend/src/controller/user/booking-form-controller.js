import service from "../../service/user/booking-form-service.js";

const handler = (fn, status = 200) => async (req, res, next) => {
  try {
    res.status(status).json({ data: await fn(req) });
  } catch (e) {
    next(e);
  }
};

export default {
  get: handler((req) => service.get(req.user)),
  save: handler((req) => service.save(req.user, req.body)),
};
