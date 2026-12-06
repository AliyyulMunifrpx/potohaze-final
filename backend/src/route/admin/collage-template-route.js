import express from "express";
import collageTemplateController from "../../controller/admin/collage-template-controller.js";

// Mount di router admin kamu (yang sudah pakai authMiddleware + requireRole("SUPER_ADMIN")):
//   adminRouter.use("/collage-templates", collageTemplateRouter);
// Path di sini "/" dan "/:id", jangan ulangi "/collage-templates".
const collageTemplateRouter = express.Router();

collageTemplateRouter.get("/", collageTemplateController.list);
collageTemplateRouter.post("/", collageTemplateController.create);
collageTemplateRouter.get("/:id", collageTemplateController.getById);
collageTemplateRouter.patch("/:id", collageTemplateController.update);
collageTemplateRouter.delete("/:id", collageTemplateController.remove);

export default collageTemplateRouter;
