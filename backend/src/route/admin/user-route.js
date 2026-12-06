import express from "express";
import adminUserController from "../../controller/admin/user-controller.js";

const userRouter = express.Router();

userRouter.get("/", adminUserController.listUsers);
userRouter.patch("/:id/status", adminUserController.updateUserStatus);

export default userRouter;
