export const PROFILE_BUCKET = process.env.PROFILE_BUCKET || "profile-images"; // bucket Supabase Storage, harus PUBLIC

export const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB
export const AVATAR_UPLOAD = { maxBytes: MAX_AVATAR_BYTES, tooLargeCode: "AVATAR_TOO_LARGE" };

export const MAX_NAME_LENGTH = 100;

// Sama dengan register (bcrypt hanya membaca 72 byte pertama).
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;
