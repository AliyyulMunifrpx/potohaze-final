import express from "express";
import verifyEmailController from "../../controller/auth/verify-email-controller.js";

// Mount di router auth kamu (path jadi /api/auth/verify-email):
//   authRouter.use("/verify-email", verifyEmailRouter);
const verifyEmailRouter = express.Router();

verifyEmailRouter.post("/", verifyEmailController.verify);

export default verifyEmailRouter;
