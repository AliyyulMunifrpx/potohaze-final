import express from "express";
import bookingGalleryController from "../../controller/user/booking-gallery-controller.js";

// Dipasang di route/user/index.js SEBELUM router /bookings dan TANPA cek plan:
// gallery bisa dipakai akun trial maupun yang sudah expired (gratis), hanya butuh login.
//   userRouter.use("/bookings/:id/gallery", authMiddleware, bookingGalleryRouter);
// mergeParams supaya :id dari path induk terbaca.
const bookingGalleryRouter = express.Router({ mergeParams: true });

bookingGalleryRouter.get("/", bookingGalleryController.get);
bookingGalleryRouter.put("/", bookingGalleryController.save);
bookingGalleryRouter.post("/send", bookingGalleryController.send);
bookingGalleryRouter.delete("/", bookingGalleryController.remove);

export default bookingGalleryRouter;
