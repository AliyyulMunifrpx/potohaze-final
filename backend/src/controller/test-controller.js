import testService from "../service/test-service.js";

async function test(req, res, next) {
  try {
    const result = await testService.test(req.body);
    res.json({
      data: result,
    });
  } catch (e) {
    next(e);
  }
}
export default {
  test,
};
