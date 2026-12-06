import companyProfileService from "../../service/user/company-profile-service.js";

const handler = (fn, status) => async (req, res, next) => {
  try {
    const result = await fn(req);
    res.status(status ?? 200).json({ data: result });
  } catch (e) {
    next(e);
  }
};

const listTemplates = handler((req) => companyProfileService.listTemplates(req.user));
const getTemplate = handler((req) => companyProfileService.getTemplate(req.user, { id: req.params.id }));
const get = handler((req) => companyProfileService.get(req.user));
const create = handler((req) => companyProfileService.create(req.user, req.body), 201);
const update = handler((req) => companyProfileService.update(req.user, req.body));
const publish = handler((req) => companyProfileService.publish(req.user));
const unpublish = handler((req) => companyProfileService.unpublish(req.user));
const remove = handler(async (req) => {
  await companyProfileService.remove(req.user);
  return "OK";
});

export default { listTemplates, getTemplate, get, create, update, publish, unpublish, remove };
