import bookingService from "../../service/user/booking-service.js";

async function create(req, res, next) {
  try {
    const result = await bookingService.create(req.user, req.body);
    res.status(201).json({ data: result });
  } catch (e) {
    next(e);
  }
}

async function list(req, res, next) {
  try {
    const result = await bookingService.list(req.user, req.query);
    res.json(result);
  } catch (e) {
    next(e);
  }
}

async function getById(req, res, next) {
  try {
    const result = await bookingService.getById(req.user, {
      id: req.params.id,
    });
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

async function update(req, res, next) {
  try {
    const result = await bookingService.update(req.user, {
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
    await bookingService.remove(req.user, { id: req.params.id });
    res.json({ data: "OK" });
  } catch (e) {
    next(e);
  }
}

export default {
  create,
  list,
  getById,
  update,
  remove,
};
