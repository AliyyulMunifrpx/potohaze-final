import chatRenderService from "../../service/user/chat-render-service.js";

async function render(req, res, next) {
  try {
    const result = await chatRenderService.render(req.user, {
      id: req.params.id,
      template_id: req.params.templateId,
      ...(req.query.payment_id !== undefined && { payment_id: req.query.payment_id }),
      ...(req.query.tz !== undefined && { tz: req.query.tz }),
    });
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

export default { render };
