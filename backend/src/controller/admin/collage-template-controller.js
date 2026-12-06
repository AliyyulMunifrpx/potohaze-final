import collageTemplateService from "../../service/admin/collage-template-service.js";

const handler = (fn, status) => async (req, res, next) => {
  try {
    res.status(status ?? 200).json({ data: await fn(req) });
  } catch (e) {
    next(e);
  }
};

const list = handler(() => collageTemplateService.list());
const getById = handler((req) => collageTemplateService.getById({ id: req.params.id }));
const create = handler((req) => collageTemplateService.create(req.body), 201);
const update = handler((req) => collageTemplateService.update({ ...req.body, id: req.params.id }));
const remove = handler(async (req) => {
  await collageTemplateService.remove({ id: req.params.id });
  return "OK";
});

export default { list, getById, create, update, remove };
