import collageAssetService from "../../service/admin/collage-asset-service.js";

const handler = (fn, status) => async (req, res, next) => {
  try {
    res.status(status ?? 200).json({ data: await fn(req) });
  } catch (e) {
    next(e);
  }
};

const list = handler(() => collageAssetService.list());
const upload = handler((req) => collageAssetService.upload(req.body, req.file), 201);
const remove = handler(async (req) => {
  await collageAssetService.remove({ id: req.params.id });
  return "OK";
});

export default { list, upload, remove };
