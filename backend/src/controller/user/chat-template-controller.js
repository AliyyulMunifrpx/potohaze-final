import chatTemplateService from "../../service/user/chat-template-service.js";

const handler = (fn, status) => async (req, res, next) => {
  try {
    res.status(status ?? 200).json({ data: await fn(req) });
  } catch (e) {
    next(e);
  }
};

const list = handler((req) => chatTemplateService.list(req.user, { ...(req.query.kind !== undefined && { kind: req.query.kind }) }));
const getById = handler((req) => chatTemplateService.getById(req.user, { id: req.params.id }));
const create = handler((req) => chatTemplateService.create(req.user, req.body), 201);
const update = handler((req) => chatTemplateService.update(req.user, { ...req.body, id: req.params.id }));
const remove = handler(async (req) => {
  await chatTemplateService.remove(req.user, { id: req.params.id });
  return "OK";
});
const placeholders = handler(() => chatTemplateService.placeholders());

export default { list, getById, create, update, remove, placeholders };
