import multer from "multer";
import { ResponseError } from "../error/response-error.js";
import { MAX_ASSET_BYTES } from "../config/compro.js";

// npm i multer
// Satu file di field "file", ditahan di memori (maks MAX_ASSET_BYTES), diperiksa isinya di service.
const single = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_ASSET_BYTES, files: 1, fields: 5 },
}).single("file");

export function uploadImage(req, res, next) {
  single(req, res, (err) => {
    if (!err) return next();
    if (err.code === "LIMIT_FILE_SIZE") {
      return next(new ResponseError(413, "ASSET_TOO_LARGE", { max_bytes: MAX_ASSET_BYTES }));
    }
    next(new ResponseError(400, "UPLOAD_FAILED"));
  });
}
