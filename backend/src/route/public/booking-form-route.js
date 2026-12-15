import express from "express";
import controller from "../../controller/public/booking-form-controller.js";
import { rateLimit } from "../../lib/rate-limit.js";
import { IP_GET_LIMIT, IP_GET_WINDOW_MS, IP_POST_LIMIT, IP_POST_WINDOW_MS } from "../../config/booking-form.js";

// Tanpa auth. Di router publik yang sudah ada:
//   publicRouter.use("/booking-forms", bookingFormPublicRouter);
// Pembatas IP butuh app.set("trust proxy", 1) (sudah ada di setup cookie-mu), kalau tidak semua klien terlihat satu IP.
const router = express.Router();

router.get("/:slug", rateLimit({ limit: IP_GET_LIMIT, windowMs: IP_GET_WINDOW_MS }), controller.getForm);
router.post("/:slug/requests", rateLimit({ limit: IP_POST_LIMIT, windowMs: IP_POST_WINDOW_MS }), controller.createRequest);

export default router;
