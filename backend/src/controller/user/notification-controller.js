import notificationService from "../../service/user/notification-service.js";

const handler = (fn) => async (req, res, next) => {
  try {
    res.json({ data: await fn(req) });
  } catch (e) {
    next(e);
  }
};

const list = handler((req) => notificationService.list(req.user, req.query));
const unreadCount = handler((req) => notificationService.unreadCount(req.user));
const markRead = handler((req) => notificationService.markRead(req.user, { id: req.params.id }));
const readAll = handler((req) => notificationService.readAll(req.user));

export default { list, unreadCount, markRead, readAll };
