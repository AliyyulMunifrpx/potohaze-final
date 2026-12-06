import bookingGalleryService from "../../service/user/booking-gallery-service.js";

async function get(req, res, next) {
  try {
    res.json({ data: await bookingGalleryService.get(req.user, { id: req.params.id }) });
  } catch (e) {
    next(e);
  }
}

async function save(req, res, next) {
  try {
    res.json({
      data: await bookingGalleryService.save(req.user, { ...req.body, id: req.params.id }),
    });
  } catch (e) {
    next(e);
  }
}

async function send(req, res, next) {
  try {
    res.json({ data: await bookingGalleryService.send(req.user, { id: req.params.id }) });
  } catch (e) {
    next(e);
  }
}

async function remove(req, res, next) {
  try {
    await bookingGalleryService.remove(req.user, { id: req.params.id });
    res.json({ data: "OK" });
  } catch (e) {
    next(e);
  }
}

export default { get, save, send, remove };
