import express from "express";
import calendarController from "../../controller/user/calendar-controller.js";

const calendarRouter = express.Router();

calendarRouter.get("/", calendarController.get);

export default calendarRouter;
