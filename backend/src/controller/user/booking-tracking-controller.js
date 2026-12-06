import bookingTrackingService from "../../service/user/booking-tracking-service.js";

async function get(req, res, next) {
  try {
    res.json({ data: await bookingTrackingService.get(req.user, { id: req.params.id }) });
  } catch (e) {
    next(e);
  }
}

async function setEnabled(req, res, next) {
  try {
    res.json({
      data: await bookingTrackingService.setEnabled(req.user, {
        id: req.params.id,
        enabled: req.body?.enabled,
      }),
    });
  } catch (e) {
    next(e);
  }
}

async function regenerate(req, res, next) {
  try {
    res.json({ data: await bookingTrackingService.regenerate(req.user, { id: req.params.id }) });
  } catch (e) {
    next(e);
  }
}

export default { get, setEnabled, regenerate };
