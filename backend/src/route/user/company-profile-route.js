import express from "express";
import companyProfileController from "../../controller/user/company-profile-controller.js";
import comproAssetController from "../../controller/user/compro-asset-controller.js";
import { uploadImage } from "../../middleware/upload-middleware.js";

const companyProfileRouter = express.Router();

companyProfileRouter.get("/templates", companyProfileController.listTemplates);
companyProfileRouter.get("/templates/:id", companyProfileController.getTemplate);

companyProfileRouter.get("/assets", comproAssetController.list);
companyProfileRouter.post("/assets", uploadImage, comproAssetController.upload);
companyProfileRouter.delete("/assets/:id", comproAssetController.remove);

companyProfileRouter.post("/publish", companyProfileController.publish);
companyProfileRouter.post("/unpublish", companyProfileController.unpublish);

companyProfileRouter.get("/", companyProfileController.get);
companyProfileRouter.post("/", companyProfileController.create);
companyProfileRouter.patch("/", companyProfileController.update);
companyProfileRouter.delete("/", companyProfileController.remove);

export default companyProfileRouter;
