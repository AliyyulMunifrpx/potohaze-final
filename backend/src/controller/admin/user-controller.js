import adminUserService from "../../service/admin/user-service.js";

async function listUsers(req, res, next) {
  try {
    const result = await adminUserService.listUsers(req.query);
    res.json(result);
  } catch (e) {
    next(e);
  }
}

async function updateUserStatus(req, res, next) {
  try {
    const result = await adminUserService.updateUserStatus({
      id: req.params.id,
      is_active: req.body.is_active,
    });
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

export default {
  listUsers,
  updateUserStatus,
};
