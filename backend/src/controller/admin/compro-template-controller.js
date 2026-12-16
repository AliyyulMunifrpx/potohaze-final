import comproTemplateService from "../../service/admin/compro-template-service.js";

async function list(req, res, next) {
  try {
    res.json({ data: await comproTemplateService.list() });
  } catch (e) {
    next(e);
  }
}

async function getById(req, res, next) {
  try {
    res.json({
      data: await comproTemplateService.getById({ id: req.params.id }),
    });
  } catch (e) {
    next(e);
  }
}

async function create(req, res, next) {
  try {
    res
      .status(201)
      .json({ data: await comproTemplateService.create(req.body) });
  } catch (e) {
    next(e);
  }
}

async function update(req, res, next) {
  try {
    const result = await comproTemplateService.update({
      ...req.body,
      id: req.params.id,
    });
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

async function uploadPreview(req, res, next) {
  try {
    const result = await comproTemplateService.uploadPreview(
      { id: req.params.id },
      req.file,
    );
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

async function remove(req, res, next) {
  try {
    await comproTemplateService.remove({ id: req.params.id });
    res.json({ data: "OK" });
  } catch (e) {
    next(e);
  }
}

export default { list, getById, create, update, uploadPreview, remove };
