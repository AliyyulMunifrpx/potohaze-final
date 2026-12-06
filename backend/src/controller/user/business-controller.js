import businessService from "../../service/user/business-service.js";

const wrap = (fn) => async (req, res, next) => {
  try {
    res.json({ data: await fn(req) });
  } catch (e) {
    next(e);
  }
};

const get = wrap((req) => businessService.get(req.user));
const update = wrap((req) => businessService.update(req.user, req.body));
const uploadLogo = wrap((req) => businessService.uploadLogo(req.user, req.file));
const removeLogo = wrap((req) => businessService.removeLogo(req.user));

export default { get, update, uploadLogo, removeLogo };
