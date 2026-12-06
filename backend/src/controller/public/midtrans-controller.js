import midtransService from "../../service/public/midtrans-service.js";

async function notification(req, res, next) {
  try {
    res.status(200).json({ data: await midtransService.handleNotification(req.body) });
  } catch (e) {
    next(e);
  }
}

export default { notification };
