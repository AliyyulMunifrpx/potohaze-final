import express from "express";
import chatTemplateController from "../../controller/user/chat-template-controller.js";
import customerChatRenderController from "../../controller/user/customer-chat-render-controller.js";

// Mount: userRouter.use("/chat-templates", guard, chatTemplateRouter);
// "/placeholders" harus di atas "/:id".
const chatTemplateRouter = express.Router();

chatTemplateRouter.get("/placeholders", chatTemplateController.placeholders);
chatTemplateRouter.get("/", chatTemplateController.list);
chatTemplateRouter.post("/", chatTemplateController.create);

chatTemplateRouter.get("/:id", chatTemplateController.getById);
chatTemplateRouter.patch("/:id", chatTemplateController.update);
chatTemplateRouter.delete("/:id", chatTemplateController.remove);

export default chatTemplateRouter;
