import express from "express";
import googleController from "../../controller/auth/google-controller.js";

// Mount di router auth kamu (path jadi /api/auth/google/nonce dan /api/auth/google):
//   authRouter.use("/google", googleRouter);
const googleRouter = express.Router();

googleRouter.post("/nonce", googleController.nonce);
googleRouter.post("/", googleController.login);

export default googleRouter;
