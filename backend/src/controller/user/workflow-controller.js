import workflowService from "../../service/user/workflow-service.js";

async function list(req, res, next) {
  try {
    const result = await workflowService.list(req.user);
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

async function create(req, res, next) {
  try {
    const result = await workflowService.create(req.user, req.body);
    res.status(201).json({ data: result });
  } catch (e) {
    next(e);
  }
}

async function update(req, res, next) {
  try {
    const result = await workflowService.update(req.user, {
      ...req.body,
      id: req.params.id,
    });
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

async function reorder(req, res, next) {
  try {
    const result = await workflowService.reorder(req.user, req.body);
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

async function remove(req, res, next) {
  try {
    await workflowService.remove(req.user, {
      id: req.params.id,
      force: req.query.force,
    });
    res.json({ data: "OK" });
  } catch (e) {
    next(e);
  }
}

export default {
  list,
  create,
  update,
  reorder,
  remove,
};
