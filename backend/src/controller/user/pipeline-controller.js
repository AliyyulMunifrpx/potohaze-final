import pipelineService from "../../service/user/pipeline-service.js";

async function get(req, res, next) {
  try {
    res.json({ data: await pipelineService.get(req.user, req.query) });
  } catch (e) {
    next(e);
  }
}

async function move(req, res, next) {
  try {
    res.json({
      data: await pipelineService.move(req.user, {
        ...req.body,
        id: req.params.id,
      }),
    });
  } catch (e) {
    next(e);
  }
}

export default { get, move };
