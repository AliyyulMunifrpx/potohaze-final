import express from "express";
import controller from "../../controller/user/booking-request-controller.js";

// userRouter.use("/booking-requests", authMiddleware, bookingRequestRouter);
// Tanpa guard plan: kotak masuk tetap bisa dibuka / ditolak walau akun turun ke free. Menerima = membuat booking,
// jadi tunduk pada kuota plan seperti membuat booking biasa.
const router = express.Router();

router.get("/", controller.list);
router.get("/:id", controller.get);
router.post("/:id/accept", controller.accept);
router.post("/:id/reject", controller.reject);

export default router;
