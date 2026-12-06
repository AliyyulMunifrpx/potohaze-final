import express from "express";
import workflowController from "../../controller/user/workflow-controller.js";

const workflowRouter = express.Router();

workflowRouter.get("/", workflowController.list);
workflowRouter.post("/", workflowController.create);
workflowRouter.put("/order", workflowController.reorder);
workflowRouter.patch("/:id", workflowController.update);
workflowRouter.delete("/:id", workflowController.remove);

export default workflowRouter;
