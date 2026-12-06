import express from "express";
import pipelineController from "../../controller/user/pipeline-controller.js";

// Mount di router user dengan guard plan (GET selalu boleh, memindah booking = tulis):
//   userRouter.use("/pipeline", guard, pipelineRouter);
const pipelineRouter = express.Router();

pipelineRouter.get("/", pipelineController.get);
pipelineRouter.put("/bookings/:id/stage", pipelineController.move);

export default pipelineRouter;
