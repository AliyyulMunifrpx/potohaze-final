import bookingChecklistService from "../../service/user/booking-checklist-service.js";

const handler = (fn, status) => async (req, res, next) => {
  try {
    res.status(status ?? 200).json({ data: await fn(req) });
  } catch (e) {
    next(e);
  }
};

const list = handler((req) => bookingChecklistService.list(req.user, { id: req.params.id }));
const add = handler((req) => bookingChecklistService.add(req.user, { ...req.body, id: req.params.id }), 201);
const update = handler((req) =>
  bookingChecklistService.update(req.user, { ...req.body, id: req.params.id, item_id: req.params.itemId }),
);
const remove = handler((req) =>
  bookingChecklistService.remove(req.user, { id: req.params.id, item_id: req.params.itemId }),
);
const reorder = handler((req) => bookingChecklistService.reorder(req.user, { ...req.body, id: req.params.id }));
const applyTemplate = handler((req) => bookingChecklistService.applyTemplate(req.user, { id: req.params.id }));

export default { list, add, update, remove, reorder, applyTemplate };
