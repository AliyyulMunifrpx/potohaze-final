import express from "express";
import adminStatsController from "../../controller/admin/stats-controller.js";

const statsRouter = express.Router();

statsRouter.get("/", adminStatsController.getStats);
export default statsRouter;
