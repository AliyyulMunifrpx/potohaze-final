import express from "express";
import chatTemplateController from "../../controller/admin/chat-template-controller.js";

// Mount di router admin (yang sudah pakai authMiddleware + requireRole("SUPER_ADMIN")):
//   adminRouter.use("/chat-templates", chatTemplateRouter);
const chatTemplateRouter = express.Router();

chatTemplateRouter.get("/", chatTemplateController.list);
chatTemplateRouter.post("/", chatTemplateController.create);
chatTemplateRouter.get("/:id", chatTemplateController.getById);
chatTemplateRouter.patch("/:id", chatTemplateController.update);
chatTemplateRouter.delete("/:id", chatTemplateController.remove);

export default chatTemplateRouter;
