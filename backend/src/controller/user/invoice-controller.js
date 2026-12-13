import invoiceService from "../../service/user/invoice-service.js";

async function get(req, res, next) {
  try {
    const result = await invoiceService.get(req.user, {
      id: req.params.id,
      payment_id: req.params.paymentId,
      ...(req.query.tz !== undefined && { tz: req.query.tz }),
    });
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

async function getForBooking(req, res, next) {
  try {
    const result = await invoiceService.getForBooking(req.user, {
      id: req.params.id,
      ...(req.query.tz !== undefined && { tz: req.query.tz }),
    });
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

export default { get, getForBooking };
