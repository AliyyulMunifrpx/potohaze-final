import bookingModalService from "../../service/user/booking-modal-service.js";

const handler = (fn, status) => async (req, res, next) => {
  try {
    res.status(status ?? 200).json({ data: await fn(req) });
  } catch (e) {
    next(e);
  }
};

const list = handler((req) => bookingModalService.list(req.user, { id: req.params.id }));
const add = handler((req) => bookingModalService.add(req.user, { ...req.body, id: req.params.id }), 201);
const update = handler((req) =>
  bookingModalService.update(req.user, { ...req.body, id: req.params.id, item_id: req.params.itemId }),
);
const remove = handler((req) =>
  bookingModalService.remove(req.user, { id: req.params.id, item_id: req.params.itemId }),
);
const reorder = handler((req) => bookingModalService.reorder(req.user, { ...req.body, id: req.params.id }));
const applyTemplate = handler((req) => bookingModalService.applyTemplate(req.user, { id: req.params.id }));

export default { list, add, update, remove, reorder, applyTemplate };
