import express from "express";
import authController from "../../controller/auth/auth-controller.js";
import { authMiddleware } from "../../middleware/auth-middleware.js";
import { verifyTurnstile } from "../../middleware/turnstile-middleware.js";
import googleRouter from "./google-route.js";
import verifyEmailRouter from "./verify-email-route.js";
import emailChangeRouter from "./email-change-route.js";

const authRouter = express.Router();
authRouter.use("/verify-email", verifyEmailRouter);
authRouter.use("/google", googleRouter);
authRouter.post("/register", verifyTurnstile, authController.register);
authRouter.post(
  "/resend-verification",
  verifyTurnstile,
  authController.resendVerification,
);
authRouter.use(emailChangeRouter);
authRouter.post("/login", authController.login);
authRouter.post("/refresh", authController.refresh);
authRouter.post("/logout", authMiddleware, authController.logout);
authRouter.post("/forgot-password", verifyTurnstile, authController.forgot);

authRouter.post("/reset-password", authController.reset);

export default authRouter;
