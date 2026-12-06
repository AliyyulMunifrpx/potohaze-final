import express from "express";
import additionalCostController from "../../controller/user/additional-cost-controller.js";

const additionalCostRouter = express.Router();

additionalCostRouter.get("/", additionalCostController.list);
additionalCostRouter.post("/", additionalCostController.create);
additionalCostRouter.patch("/:id", additionalCostController.update);
additionalCostRouter.delete("/:id", additionalCostController.remove);

export default additionalCostRouter;
