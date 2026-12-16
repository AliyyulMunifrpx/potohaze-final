import express from "express";
import { uploadImage } from "../../middleware/upload-middleware.js";
import comproTemplateController from "../../controller/admin/compro-template-controller.js";

// Mount di router admin kamu (yang sudah pakai authMiddleware + requireRole("SUPER_ADMIN")):
//   adminRouter.use("/compro-templates", comproTemplateRouter);
// Ingat: path di sini "/" dan "/:id", jangan ulangi "/compro-templates".
const comproTemplateRouter = express.Router();

comproTemplateRouter.get("/", comproTemplateController.list);
comproTemplateRouter.post("/", comproTemplateController.create);
comproTemplateRouter.get("/:id", comproTemplateController.getById);
comproTemplateRouter.patch("/:id", comproTemplateController.update);
comproTemplateRouter.put(
  "/:id/preview",
  uploadImage,
  comproTemplateController.uploadPreview,
);
comproTemplateRouter.delete("/:id", comproTemplateController.remove);

export default comproTemplateRouter;
