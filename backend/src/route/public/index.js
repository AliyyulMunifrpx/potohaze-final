import express from "express";
import publicCompanyProfileController from "../../controller/public/company-profile-controller.js";
import publicTrackingController from "../../controller/public/tracking-controller.js";
import publicMidtransController from "../../controller/public/midtrans-controller.js";
import gallerySelectionController from "../../controller/public/gallery-selection-controller.js";
import bookingFormPublicRouter from "./booking-form-route.js"; // route/public

// Tanpa auth. Di app: app.use("/api/public", publicRouter);
// Disarankan pasang rate limit (mis. express-rate-limit) di prefix ini.
const publicRouter = express.Router();
publicRouter.use("/booking-forms", bookingFormPublicRouter);
publicRouter.get(
  "/company-profiles/:slug",
  publicCompanyProfileController.getBySlug,
);
publicRouter.get("/tracking/:token", publicTrackingController.getByToken);
publicRouter.post(
  "/midtrans/notification",
  publicMidtransController.notification,
);
publicRouter.put(
  "/tracking/:token/gallery/selection",
  gallerySelectionController.save,
);
export default publicRouter;
