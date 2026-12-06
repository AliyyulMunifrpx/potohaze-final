import customerService from "../../service/user/customer-service.js";

async function create(req, res, next) {
  try {
    res.status(201).json({ data: await customerService.create(req.user, req.body) });
  } catch (e) {
    next(e);
  }
}

async function list(req, res, next) {
  try {
    res.json(await customerService.list(req.user, req.query));
  } catch (e) {
    next(e);
  }
}

async function sources(req, res, next) {
  try {
    res.json({ data: await customerService.sources(req.user) });
  } catch (e) {
    next(e);
  }
}

async function getById(req, res, next) {
  try {
    res.json({ data: await customerService.getById(req.user, { id: req.params.id }) });
  } catch (e) {
    next(e);
  }
}

async function update(req, res, next) {
  try {
    res.json({
      data: await customerService.update(req.user, { ...req.body, id: req.params.id }),
    });
  } catch (e) {
    next(e);
  }
}

async function remove(req, res, next) {
  try {
    await customerService.remove(req.user, { id: req.params.id, force: req.query.force });
    res.json({ data: "OK" });
  } catch (e) {
    next(e);
  }
}

export default { create, list, sources, getById, update, remove };
