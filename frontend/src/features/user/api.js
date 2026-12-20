import api from "../../lib/api/client.js"; // sesuaikan: samakan dengan import di file api Anda yang lain

// Kontrak yang belum ada dokumennya (update-me, upload-avatar, change-email,
// change-password) saya tebak. Semuanya ada di file ini, jadi kalau salah
// cukup ubah di sini.

// Nama field multipart untuk foto. Tebakan: nama resource.
const AVATAR_FIELD = "file";

// PATCH /users/me. payload: { name?, timezone? }. Email dan password ditolak 400.
export async function updateMe(payload) {
  const res = await api.patch("/users/me", payload);
  return res.data.data;
}

// PUT /users/me/avatar (multipart, maks 2 MB, JPEG / PNG / WebP)
export async function uploadAvatar(file) {
  const form = new FormData();
  form.append(AVATAR_FIELD, file);

  const res = await api.put("/users/me/avatar", form);
  return res.data.data;
}

export async function deleteAvatar() {
  const res = await api.delete("/users/me/avatar");
  return res.data;
}

// Konfirmasi dikirim ke email LAMA dan BARU; email akun berganti setelah keduanya
// dikonfirmasi. Tidak minta password. Nama field body: tebakan.
export async function changeEmail(email) {
  const res = await api.post("/users/me/email", { new_email: email });
  return res.data;
}

// Akun yang hanya login lewat Google: PASSWORD_NOT_SET.
// Setelah berhasil, session lain keluar dan session ini tetap. Nama field: tebakan.
export async function changePassword({ currentPassword, newPassword }) {
  const res = await api.patch("/users/me/password", {
    current_password: currentPassword,
    new_password: newPassword,
  });
  return res.data;
}
