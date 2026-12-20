import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { errorMiddleware } from "../middleware/error-middleware.js";
import { getAllowedOrigins } from "../utils/auth-cookies.js";
import { healthHandler } from "../utils/keep-alive.js";
import adminRouter from "../route/admin/index-route.js";
import authRouter from "../route/auth/auth-route.js";
import userRouter from "../route/user/index-route.js";
import { originGuard } from "./../middleware/origin-middleware.js";
import publicRouter from "../route/public/index.js";

export const web = express();
web.get("/health", healthHandler);

web.use(cors({ origin: getAllowedOrigins(), credentials: true }));
web.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);
web.use(cookieParser());
web.use(originGuard);
web.set("trust proxy", 1);
web.use("/api/public", publicRouter);
web.use("/api/auth", authRouter);
web.use("/api", userRouter);
web.use("/api/admin", adminRouter);
web.use(errorMiddleware);
