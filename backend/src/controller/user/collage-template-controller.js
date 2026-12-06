import collageTemplateService from "../../service/user/collage-template-service.js";

const handler = (fn) => async (req, res, next) => {
  try {
    res.json({ data: await fn(req) });
  } catch (e) {
    next(e);
  }
};

const list = handler((req) => collageTemplateService.list(req.user));
const getById = handler((req) => collageTemplateService.getById(req.user, { id: req.params.id }));

export default { list, getById };
