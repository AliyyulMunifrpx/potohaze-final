import customerChatRenderService from "../../service/user/customer-chat-render-service.js";

async function render(req, res, next) {
  try {
    const result = await customerChatRenderService.render(req.user, {
      id: req.params.id,
      template_id: req.params.templateId,
      ...(req.query.tz !== undefined && { tz: req.query.tz }),
    });
    res.json({ data: result });
  } catch (e) {
    next(e);
  }
}

export default { render };
