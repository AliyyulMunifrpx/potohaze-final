import logger from "../application/logging.js";
import { ResponseError } from "../error/response-error.js";

const errorMiddleware = (error, req, res, next) => {
  if (!error) return next();

  console.error("ERROR OBJECT:", error);
  console.error("ERROR MESSAGE:", error?.message);
  console.error("ERROR STACK:", error?.stack);
  console.error("ERROR CODE:", error?.code);

  if (error instanceof ResponseError) {
    return res.status(error.status).json({
      errors: error.message,
      ...(error.details !== undefined && {
        details: error.details,
      }),
    });
  }

  return res.status(500).json({
    errors:
      process.env.NODE_ENV === "production"
        ? "INTERNAL_SERVER_ERROR"
        : (error?.message ?? "UNKNOWN_ERROR"),
  });
};

export { errorMiddleware };
