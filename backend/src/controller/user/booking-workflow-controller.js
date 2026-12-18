import bookingWorkflowService from "../../service/user/booking-workflow-service.js";

async function list(req, res, next) {
  try {
    const result = await bookingWorkflowService.list(req.user, {
      id: req.params.id,
    });
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

async function update(req, res, next) {
  try {
    const result = await bookingWorkflowService.update(req.user, {
      ...req.body,
      id: req.params.id,
      workflow_booking_id: req.params.workflowBookingId,
    });
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

async function add(req, res, next) {
  try {
    const result = await bookingWorkflowService.add(req.user, { ...req.body, id: req.params.id });
    res.status(201).json({ data: result });
  } catch (e) {
    next(e);
  }
}

async function remove(req, res, next) {
  try {
    const result = await bookingWorkflowService.remove(req.user, {
      id: req.params.id,
      workflow_booking_id: req.params.workflowBookingId,
    });
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

async function reorder(req, res, next) {
  try {
    const result = await bookingWorkflowService.reorder(req.user, { ...req.body, id: req.params.id });
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

export default {
  list,
  update,
  add,
  remove,
  reorder,
};
