import multer from "multer";
import { ResponseError } from "../error/response-error.js";

// npm i multer (sudah terpasang kalau compro dipakai)
// Satu file di field "file", ditahan di memori, isinya diperiksa di service (magic bytes).
//   router.put("/me/avatar", uploadImage({ maxBytes, tooLargeCode: "AVATAR_TOO_LARGE" }), controller.upload)
export function uploadImage({ maxBytes, tooLargeCode }) {
  const single = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxBytes, files: 1, fields: 5 },
  }).single("file");

  return (req, res, next) => {
    single(req, res, (err) => {
      if (!err) return next();

      // Alasan asli dari multer, supaya kelihatan di terminal
      console.error("MULTER:", err.code, err.message);

      if (err.code === "LIMIT_FILE_SIZE") {
        return next(
          new ResponseError(413, tooLargeCode, { max_bytes: maxBytes }),
        );
      }

      return next(new ResponseError(400, "UPLOAD_FAILED"));
    });
  };
}
