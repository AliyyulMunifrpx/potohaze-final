import express from "express";
import businessController from "../../controller/user/business-controller.js";
import { uploadImage } from "../../middleware/image-upload-middleware.js"; // dari fitur profil
import { LOGO_UPLOAD } from "../../config/business.js";

// Route relatif; dipasang di router user, TANPA cek plan (data usaha boleh diisi akun expired):
//   userRouter.use("/business", authMiddleware, businessRouter);
const businessRouter = express.Router();

businessRouter.get("/", businessController.get);
businessRouter.patch("/", businessController.update);
businessRouter.put("/logo", uploadImage(LOGO_UPLOAD), businessController.uploadLogo);
businessRouter.delete("/logo", businessController.removeLogo);

export default businessRouter;
