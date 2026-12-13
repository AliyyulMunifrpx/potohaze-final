import express from "express";
import reportController from "../../controller/user/report-controller.js";

const reportRouter = express.Router();

reportRouter.get("/", reportController.get);

export default reportRouter;
