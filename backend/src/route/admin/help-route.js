import express from "express";
import helpController from "../../controller/admin/help-controller.js";
import { uploadImage } from "../../middleware/image-upload-middleware.js";
import { HELP_ASSET_UPLOAD } from "../../config/help.js";

// Mount di router admin kamu (yang sudah pakai authMiddleware + requireRole("SUPER_ADMIN")):
//   adminRouter.use("/help", helpRouter);
// Path di sini tanpa "/help" lagi.
const helpRouter = express.Router();

// perpustakaan gambar
helpRouter.get("/assets", helpController.listAssets);
helpRouter.post("/assets", uploadImage(HELP_ASSET_UPLOAD), helpController.uploadAsset);
helpRouter.delete("/assets/:id", helpController.removeAsset);

// halaman bantuan
helpRouter.get("/pages", helpController.list);
helpRouter.post("/pages", helpController.create);
helpRouter.get("/pages/:id", helpController.getById);
helpRouter.patch("/pages/:id", helpController.update);
helpRouter.delete("/pages/:id", helpController.remove);

export default helpRouter;
