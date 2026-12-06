import modalTemplateService from "../../service/user/modal-template-service.js";

async function list(req, res, next) {
  try {
    res.json({ data: await modalTemplateService.list(req.user) });
  } catch (e) {
    next(e);
  }
}

async function create(req, res, next) {
  try {
    res.status(201).json({ data: await modalTemplateService.create(req.user, req.body) });
  } catch (e) {
    next(e);
  }
}

async function update(req, res, next) {
  try {
    const result = await modalTemplateService.update(req.user, { ...req.body, id: req.params.id });
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

async function reorder(req, res, next) {
  try {
    res.json({ data: await modalTemplateService.reorder(req.user, req.body) });
  } catch (e) {
    next(e);
  }
}

async function remove(req, res, next) {
  try {
    await modalTemplateService.remove(req.user, { id: req.params.id });
    res.json({ data: "OK" });
  } catch (e) {
    next(e);
  }
}

export default { list, create, update, reorder, remove };
