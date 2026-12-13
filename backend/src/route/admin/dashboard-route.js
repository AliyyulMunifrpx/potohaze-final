import express from "express";
import dashboardController from "../../controller/admin/dashboard-controller.js";

// Mount di router admin (yang sudah pakai authMiddleware + requireRole("SUPER_ADMIN")):
//   adminRouter.use("/dashboard", dashboardRouter);
// Path di sini "/", jangan ulangi "/dashboard".
const dashboardRouter = express.Router();

dashboardRouter.get("/", dashboardController.get);

export default dashboardRouter;
