import helpService from "../../service/admin/help-service.js";
import helpAssetService from "../../service/admin/help-asset-service.js";

const handler = (fn, status) => async (req, res, next) => {
  try {
    res.status(status ?? 200).json({ data: await fn(req) });
  } catch (e) {
    next(e);
  }
};

// halaman bantuan
const list = handler(() => helpService.list());
const getById = handler((req) => helpService.getById({ id: req.params.id }));
const create = handler((req) => helpService.create(req.body), 201);
const update = handler((req) => helpService.update({ ...req.body, id: req.params.id }));
const remove = handler(async (req) => {
  await helpService.remove({ id: req.params.id });
  return "OK";
});

// perpustakaan gambar
const listAssets = handler(() => helpAssetService.list());
const uploadAsset = handler((req) => helpAssetService.upload(req.body, req.file), 201);
const removeAsset = handler(async (req) => {
  await helpAssetService.remove({ id: req.params.id });
  return "OK";
});

export default { list, getById, create, update, remove, listAssets, uploadAsset, removeAsset };
