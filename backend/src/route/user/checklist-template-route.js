import express from "express";
import checklistTemplateController from "../../controller/user/checklist-template-controller.js";

const checklistTemplateRouter = express.Router();

checklistTemplateRouter.get("/", checklistTemplateController.list);
checklistTemplateRouter.post("/", checklistTemplateController.create);
checklistTemplateRouter.put("/order", checklistTemplateController.reorder);
checklistTemplateRouter.patch("/:id", checklistTemplateController.update);
checklistTemplateRouter.delete("/:id", checklistTemplateController.remove);

export default checklistTemplateRouter;
