import {
  authMiddleware,
  requireRole,
} from "../../middleware/auth-middleware.js";
import collageTemplateRouter from "./collage-template-route.js";
import comproTemplateRouter from "./compro-template-route.js";
import statsRouter from "./stats-route.js";
import userRouter from "./user-route.js";
import express from "express";
import collageAssetRouter from "./collage-asset-route.js"; // route/admin/
import dashboardRouter from "./dashboard-route.js";
import helpRouter from "./help-route.js"; // route/admin/

const adminRouter = express.Router();
adminRouter.use("/collage-templates", collageTemplateRouter);
adminRouter.use("/collage-templates", collageTemplateRouter);
adminRouter.use(authMiddleware, requireRole("SUPER_ADMIN"));
adminRouter.use("/dashboard", dashboardRouter);
adminRouter.use("/collage-assets", collageAssetRouter);
adminRouter.use("/help", helpRouter);
adminRouter.use("/users", userRouter);
adminRouter.use("/stats", statsRouter);
adminRouter.use("/compro-templates", comproTemplateRouter);
export default adminRouter;
