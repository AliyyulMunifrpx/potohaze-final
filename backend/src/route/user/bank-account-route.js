import express from "express";
import bankAccountController from "../../controller/user/bank-account-controller.js";

// Mount: userRouter.use("/bank-accounts", guard, bankAccountRouter);
const bankAccountRouter = express.Router();

bankAccountRouter.get("/", bankAccountController.list);
bankAccountRouter.post("/", bankAccountController.create);
bankAccountRouter.patch("/:id", bankAccountController.update);
bankAccountRouter.delete("/:id", bankAccountController.remove);

export default bankAccountRouter;
