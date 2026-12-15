import express from "express";
import notificationController from "../../controller/user/notification-controller.js";

// Mount di router user (cukup authMiddleware, tanpa guard plan: semua plan termasuk free / expired):
//   userRouter.use("/notifications", authMiddleware, notificationRouter);
const notificationRouter = express.Router();

notificationRouter.get("/", notificationController.list);
notificationRouter.get("/unread-count", notificationController.unreadCount);
notificationRouter.post("/read-all", notificationController.readAll);
notificationRouter.patch("/:id/read", notificationController.markRead);

export default notificationRouter;
