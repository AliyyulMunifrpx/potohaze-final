import bookingPaymentService from "../../service/user/booking-payment-service.js";

async function list(req, res, next) {
  try {
    const result = await bookingPaymentService.list(req.user, {
      id: req.params.id,
    });
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

async function create(req, res, next) {
  try {
    const result = await bookingPaymentService.create(req.user, {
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
    const result = await bookingPaymentService.update(req.user, {
      ...req.body,
      id: req.params.id,
      payment_id: req.params.paymentId,
    });
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

async function remove(req, res, next) {
  try {
    const result = await bookingPaymentService.remove(req.user, {
      id: req.params.id,
      payment_id: req.params.paymentId,
    });
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

export default {
  list,
  create,
  update,
  remove,
};
