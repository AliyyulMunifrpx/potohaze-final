import express from "express";
import subscriptionController from "../../controller/user/subscription-controller.js";
import { authMiddleware } from "../../middleware/auth-middleware.js";

const subscriptionRouter = express.Router();

// sengaja TANPA requireActivePlan: user baru / trial / expired harus tetap bisa lihat status, mulai trial,
// dan membeli PRO
subscriptionRouter.use(authMiddleware);

subscriptionRouter.get("/", subscriptionController.getSubscription);
subscriptionRouter.get("/plans", subscriptionController.getPlans);
subscriptionRouter.post("/start-trial", subscriptionController.startTrial);
subscriptionRouter.post("/checkout", subscriptionController.checkout);
subscriptionRouter.get("/orders", subscriptionController.listOrders);
subscriptionRouter.get("/orders/:id", subscriptionController.getOrder);

export default subscriptionRouter;
