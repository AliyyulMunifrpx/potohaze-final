import subscriptionService from "../../service/user/subscription-service.js";
import subscriptionOrderService from "../../service/user/subscription-order-service.js";

const handler = (fn, status) => async (req, res, next) => {
  try {
    res.status(status ?? 200).json({ data: await fn(req) });
  } catch (e) {
    next(e);
  }
};

const getSubscription = handler((req) => subscriptionService.getSubscription(req.user));
const getPlans = handler(() => subscriptionService.getPlans());
const startTrial = handler((req) => subscriptionService.startTrial(req.user));
const listOrders = handler((req) => subscriptionOrderService.listOrders(req.user));
const getOrder = handler((req) => subscriptionOrderService.getOrder(req.user, { id: req.params.id }));

// 201 untuk order baru, 200 kalau order PENDING yang sama dipakai ulang
async function checkout(req, res, next) {
  try {
    const { reused, order } = await subscriptionOrderService.checkout(req.user, req.body);
    res.status(reused ? 200 : 201).json({ data: order });
  } catch (e) {
    next(e);
  }
}

export default { getSubscription, getPlans, startTrial, checkout, listOrders, getOrder };
