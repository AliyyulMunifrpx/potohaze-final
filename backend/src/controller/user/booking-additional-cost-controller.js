import bookingAdditionalCostService from "../../service/user/booking-additional-cost-service.js";

async function add(req, res, next) {
  try {
    const result = await bookingAdditionalCostService.add(req.user, {
      ...req.body,
      id: req.params.id,
    });
    res.status(201).json({ data: result });
  } catch (e) {
    next(e);
  }
}

async function update(req, res, next) {
  try {
    const result = await bookingAdditionalCostService.update(req.user, {
      ...req.body,
      id: req.params.id,
      cost_id: req.params.costId,
    });
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

async function remove(req, res, next) {
  try {
    const result = await bookingAdditionalCostService.remove(req.user, {
      id: req.params.id,
      cost_id: req.params.costId,
    });
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

export default {
  add,
  update,
  remove,
};
