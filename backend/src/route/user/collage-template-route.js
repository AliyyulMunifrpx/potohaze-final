import express from "express";
import collageTemplateController from "../../controller/user/collage-template-controller.js";

// Hanya GET, jadi tidak perlu cek plan (akun expired tetap boleh melihat daftarnya; template PRO ditandai `locked`).
// Mount di router user, cukup dengan authMiddleware:
//   userRouter.use("/collage-templates", authMiddleware, collageTemplateRouter);
const collageTemplateRouter = express.Router();

collageTemplateRouter.get("/", collageTemplateController.list);
collageTemplateRouter.get("/:id", collageTemplateController.getById);

export default collageTemplateRouter;
