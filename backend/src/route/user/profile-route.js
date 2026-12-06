import express from "express";
import profileController from "../../controller/user/profile-controller.js";
import { uploadImage } from "../../middleware/image-upload-middleware.js";
import { AVATAR_UPLOAD } from "../../config/profile.js";
import authController from "../../controller/auth/auth-controller.js";

// Route relatif; dipasang di router user, bersebelahan dengan GET /users/me:
//   userRouter.use("/users", authMiddleware, profileRouter);
// (kalau mount /users kamu sudah memakai authMiddleware, cukup: userRouter.use("/users", profileRouter))
// Sengaja TANPA cek plan: akun trial / expired tetap boleh mengurus akunnya sendiri.
const profileRouter = express.Router();

profileRouter.patch("/me", profileController.updateMe);
profileRouter.get("/me", authController.me);

profileRouter.put(
  "/me/avatar",
  uploadImage(AVATAR_UPLOAD),
  profileController.uploadAvatar,
);
profileRouter.delete("/me/avatar", profileController.removeAvatar);
profileRouter.post("/me/email", profileController.changeEmail);
profileRouter.patch("/me/password", profileController.changePassword);

export default profileRouter;
