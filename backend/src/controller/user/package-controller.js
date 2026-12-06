import packageService from "../../service/user/package-service.js";

async function list(req, res, next) {
  try {
    const result = await packageService.list(req.user, req.query);
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

async function create(req, res, next) {
  try {
    const result = await packageService.create(req.user, req.body);
    res.status(201).json({ data: result });
  } catch (e) {
    next(e);
  }
}

async function getById(req, res, next) {
  try {
    const result = await packageService.getById(req.user, {
      id: req.params.id,
    });
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

async function update(req, res, next) {
  try {
    const result = await packageService.update(req.user, {
      ...req.body,
      id: req.params.id,
    });
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

async function remove(req, res, next) {
  try {
    await packageService.remove(req.user, { id: req.params.id });
    res.json({ data: "OK" });
  } catch (e) {
    next(e);
  }
}

export default {
  list,
  create,
  getById,
  update,
  remove,
};
