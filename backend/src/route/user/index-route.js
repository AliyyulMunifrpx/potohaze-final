import express from "express";
import { authMiddleware } from "../../middleware/auth-middleware.js";
import { requireActivePlanForWrites } from "../../middleware/plan-middleware.js";
import bookingRouter from "./booking-route.js";
import packageRouter from "./package-route.js";
import additionalCostRouter from "./additional-cost-route.js";
import subscriptionRouter from "./subscription-route.js";
import workflowRouter from "./workflow-route.js";
import calendarRouter from "./calendar-route.js";
import companyProfileRouter from "./company-profile-route.js";
import checklistTemplateRouter from "./checklist-template-route.js";
import customerRouter from "./customer-route.js";
import dashboardRouter from "./dashboard-route.js";
import profileRouter from "./profile-route.js";
import bookingGalleryRouter from "./booking-gallery-route.js";
import businessRouter from "./business-route.js";
import collageTemplateRouter from "./collage-template-route.js";
import pipelineRouter from "./pipeline-route.js";
import modalTemplateRouter from "./modal-template-route.js";
import chatTemplateRouter from "./chat-template-route.js";
import reportRouter from "./report-route.js";
import bankAccountRouter from "./bank-account-route.js";
import helpRouter from "./help-route.js"; // route/user/
import notificationRouter from "./notification-route.js";
import bookingFormRouter from "./booking-form-route.js"; // route/user
import bookingRequestRouter from "./booking-request-route.js"; // route/user
const userRouter = express.Router();

// Auth + cek plan dipasang sekali per prefix:
// GET selalu boleh (akun expired tetap bisa lihat data), tulis butuh trial / PRO aktif.
const guard = [authMiddleware, requireActivePlanForWrites];
userRouter.use("/collage-templates", authMiddleware, collageTemplateRouter);
userRouter.use("/packages", authMiddleware, packageRouter);
userRouter.use("/notifications", authMiddleware, notificationRouter);
userRouter.use("/pipeline", authMiddleware, pipelineRouter);
userRouter.use("/subscription", subscriptionRouter);
userRouter.use("/bookings/:id/gallery", authMiddleware, bookingGalleryRouter);
userRouter.use("/users", authMiddleware, profileRouter);
userRouter.use("/bookings", authMiddleware, bookingRouter);
userRouter.use("/business", authMiddleware, businessRouter);
userRouter.use("/modal-template", authMiddleware, modalTemplateRouter);
userRouter.use("/chat-templates", authMiddleware, chatTemplateRouter);
userRouter.use("/bank-accounts", authMiddleware, bankAccountRouter);
userRouter.use("/help", authMiddleware, helpRouter);

userRouter.use("/booking-form", authMiddleware, bookingFormRouter);
userRouter.use("/booking-requests", authMiddleware, bookingRequestRouter); // tanpa guard plan
userRouter.use("/reports", guard, reportRouter);
userRouter.use("/additional-costs", authMiddleware, additionalCostRouter);
userRouter.use("/workflows", authMiddleware, workflowRouter);
userRouter.use("/calendar", guard, calendarRouter);
userRouter.use("/company-profile", authMiddleware, companyProfileRouter);
userRouter.use("/checklist-template", authMiddleware, checklistTemplateRouter);
userRouter.use("/customers", authMiddleware, customerRouter);
userRouter.use("/dashboard", guard, dashboardRouter);
// di app: app.use("/api", userRouter);
export default userRouter;
