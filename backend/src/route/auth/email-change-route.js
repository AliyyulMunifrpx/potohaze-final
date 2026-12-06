import express from "express";
import emailChangeController from "../../controller/auth/email-change-controller.js";

// Publik (tanpa login): buktinya token_hash dari link email. Mount di router auth kamu:
//   authRouter.use(emailChangeRouter);
// -> POST /api/auth/confirm-email-change
const emailChangeRouter = express.Router();

emailChangeRouter.post("/confirm-email-change", emailChangeController.confirm);

export default emailChangeRouter;
