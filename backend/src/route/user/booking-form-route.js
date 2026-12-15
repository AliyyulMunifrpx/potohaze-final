import express from "express";
import controller from "../../controller/user/booking-form-controller.js";

// userRouter.use("/booking-form", authMiddleware, bookingFormRouter);
// Tanpa guard plan di route: aturan PRO ada di service (mengaktifkan form = PRO).
const router = express.Router();

router.get("/", controller.get);
router.put("/", controller.save);

export default router;
