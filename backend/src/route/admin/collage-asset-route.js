import express from "express";
import collageAssetController from "../../controller/admin/collage-asset-controller.js";
import { uploadImage } from "../../middleware/image-upload-middleware.js";
import { COLLAGE_ASSET_UPLOAD } from "../../config/collage.js";

// Mount di router admin kamu (yang sudah pakai authMiddleware + requireRole("SUPER_ADMIN")):
//   adminRouter.use("/collage-assets", collageAssetRouter);
const collageAssetRouter = express.Router();

collageAssetRouter.get("/", collageAssetController.list);
collageAssetRouter.post("/", uploadImage(COLLAGE_ASSET_UPLOAD), collageAssetController.upload);
collageAssetRouter.delete("/:id", collageAssetController.remove);

export default collageAssetRouter;
