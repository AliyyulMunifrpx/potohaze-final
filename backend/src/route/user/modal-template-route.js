import express from "express";
import modalTemplateController from "../../controller/user/modal-template-controller.js";

const modalTemplateRouter = express.Router();

modalTemplateRouter.get("/", modalTemplateController.list);
modalTemplateRouter.post("/", modalTemplateController.create);
modalTemplateRouter.put("/order", modalTemplateController.reorder);
modalTemplateRouter.patch("/:id", modalTemplateController.update);
modalTemplateRouter.delete("/:id", modalTemplateController.remove);

export default modalTemplateRouter;
