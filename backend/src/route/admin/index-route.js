import {
  authMiddleware,
  requireRole,
} from "../../middleware/auth-middleware.js";
import collageTemplateRouter from "./collage-template-route.js";
import comproTemplateRouter from "./compro-template-route.js";
import statsRouter from "./stats-route.js";
import userRouter from "./user-route.js";
import express from "express";

const adminRouter = express.Router();
adminRouter.use("/collage-templates", collageTemplateRouter);

adminRouter.use(authMiddleware, requireRole("SUPER_ADMIN"));
adminRouter.use("/users", userRouter);
adminRouter.use("/stats", statsRouter);
adminRouter.use("/company-profiles", comproTemplateRouter);
export default adminRouter;
