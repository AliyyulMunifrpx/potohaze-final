import express from "express";
import customerController from "../../controller/user/customer-controller.js";
import customerChatRenderController from "../../controller/user/customer-chat-render-controller.js";

const customerRouter = express.Router();

customerRouter.post("/", customerController.create);
customerRouter.get("/", customerController.list);
customerRouter.get("/sources", customerController.sources); // sebelum "/:id"
customerRouter.get("/:id", customerController.getById);
customerRouter.patch("/:id", customerController.update);
customerRouter.delete("/:id", customerController.remove);
customerRouter.get(
  "/:id/chat-templates/:templateId/render",
  customerChatRenderController.render,
);
export default customerRouter;
