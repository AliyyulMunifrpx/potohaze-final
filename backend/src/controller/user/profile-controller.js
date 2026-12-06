import profileService from "../../service/user/profile-service.js";

const wrap = (fn) => async (req, res, next) => {
  try {
    res.json({ data: await fn(req) });
  } catch (e) {
    next(e);
  }
};

const updateMe = wrap((req) => profileService.updateMe(req.user, req.body));
const uploadAvatar = wrap((req) => profileService.uploadAvatar(req.user, req.file));
const removeAvatar = wrap((req) => profileService.removeAvatar(req.user));
const changeEmail = wrap((req) => profileService.requestChangeEmail(req.user, req.token, req.body));
const changePassword = wrap((req) => profileService.changePassword(req.user, req.token, req.body));

export default { updateMe, uploadAvatar, removeAvatar, changeEmail, changePassword };
