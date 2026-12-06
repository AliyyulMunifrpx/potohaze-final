import comproAssetService from "../../service/user/compro-asset-service.js";

async function list(req, res, next) {
  try {
    res.json({ data: await comproAssetService.list(req.user) });
  } catch (e) {
    next(e);
  }
}

async function upload(req, res, next) {
  try {
    res.status(201).json({ data: await comproAssetService.upload(req.user, req.file) });
  } catch (e) {
    next(e);
  }
}

async function remove(req, res, next) {
  try {
    await comproAssetService.remove(req.user, { id: req.params.id });
    res.json({ data: "OK" });
  } catch (e) {
    next(e);
  }
}

export default { list, upload, remove };
