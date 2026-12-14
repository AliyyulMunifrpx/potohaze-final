import express from "express";
import helpController from "../../controller/user/help-controller.js";

// Mount di router user kamu (cukup authMiddleware, hanya GET, semua plan termasuk free / expired):
//   userRouter.use("/help", authMiddleware, helpRouter);
const helpRouter = express.Router();

helpRouter.get("/", helpController.list);
helpRouter.get("/:key", helpController.getByKey);

export default helpRouter;
