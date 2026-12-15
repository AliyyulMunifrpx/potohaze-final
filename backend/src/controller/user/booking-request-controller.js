import service from "../../service/user/booking-request-service.js";

const handler = (fn, status = 200) => async (req, res, next) => {
  try {
    res.status(status).json({ data: await fn(req) });
  } catch (e) {
    next(e);
  }
};

export default {
  list: handler((req) => service.list(req.user, req.query)),
  get: handler((req) => service.get(req.user, { id: req.params.id })),
  accept: handler((req) => service.accept(req.user, { id: req.params.id }, req.body), 201),
  reject: handler((req) => service.reject(req.user, { id: req.params.id })),
};
