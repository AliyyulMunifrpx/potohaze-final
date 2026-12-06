import express from "express";
import dashboardController from "../../controller/user/dashboard-controller.js";

const dashboardRouter = express.Router();

dashboardRouter.get("/", dashboardController.get);

export default dashboardRouter;
