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
      return next(
        new ResponseError(413, "ASSET_TOO_LARGE", {
          max_bytes: MAX_ASSET_BYTES,
        }),
      );
    }
    // Alasan asli dari multer/busboy, supaya "UPLOAD_FAILED" bisa didiagnosis:
    //   LIMIT_UNEXPECTED_FILE        -> nama field file bukan "file"
    //   Multipart: Boundary not found -> FE mengisi header Content-Type multipart sendiri (tanpa boundary)
    //   Unexpected end of form       -> body terpotong (proxy / rewrite / koneksi putus)
    //   LIMIT_FIELD_COUNT / LIMIT_FILE_COUNT -> terlalu banyak field / file
    const reason = err.code ?? err.message;
    console.error(
      `[upload] ${req.method} ${req.originalUrl} gagal: ${reason} | content-type=${req.headers["content-type"]} | content-length=${req.headers["content-length"]}`,
    );
    next(new ResponseError(400, "UPLOAD_FAILED", { reason }));
  });
}
