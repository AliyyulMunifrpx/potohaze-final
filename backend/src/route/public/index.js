import express from "express";
import publicCompanyProfileController from "../../controller/public/company-profile-controller.js";
import publicTrackingController from "../../controller/public/tracking-controller.js";
import publicMidtransController from "../../controller/public/midtrans-controller.js";

// Tanpa auth. Di app: app.use("/api/public", publicRouter);
// Disarankan pasang rate limit (mis. express-rate-limit) di prefix ini.
const publicRouter = express.Router();

publicRouter.get(
  "/company-profiles/:slug",
  publicCompanyProfileController.getBySlug,
);
publicRouter.get("/tracking/:token", publicTrackingController.getByToken);
publicRouter.post(
  "/midtrans/notification",
  publicMidtransController.notification,
);
export default publicRouter;
