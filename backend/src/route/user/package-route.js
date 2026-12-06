import express from "express";
import packageController from "../../controller/user/package-controller.js";

const packageRouter = express.Router();

packageRouter.get("/", packageController.list);
packageRouter.post("/", packageController.create);
packageRouter.get("/:id", packageController.getById);
packageRouter.patch("/:id", packageController.update);
packageRouter.delete("/:id", packageController.remove);

export default packageRouter;
