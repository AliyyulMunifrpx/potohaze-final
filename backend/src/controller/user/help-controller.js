import helpService from "../../service/user/help-service.js";

const handler = (fn) => async (req, res, next) => {
  try {
    res.json({ data: await fn(req) });
  } catch (e) {
    next(e);
  }
};

const list = handler(() => helpService.list());
const getByKey = handler((req) => helpService.getByKey({ key: req.params.key }));

export default { list, getByKey };
