import bankAccountService from "../../service/user/bank-account-service.js";

const handler = (fn, status) => async (req, res, next) => {
  try {
    res.status(status ?? 200).json({ data: await fn(req) });
  } catch (e) {
    next(e);
  }
};

const list = handler((req) => bankAccountService.list(req.user));
const create = handler((req) => bankAccountService.create(req.user, req.body), 201);
const update = handler((req) => bankAccountService.update(req.user, { ...req.body, id: req.params.id }));
const remove = handler(async (req) => {
  await bankAccountService.remove(req.user, { id: req.params.id });
  return "OK";
});

export default { list, create, update, remove };
