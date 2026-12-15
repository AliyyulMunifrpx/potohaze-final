import api from "../../../lib/api/client.js"; // sesuaikan: samakan dengan import di file api Anda yang lain

// Nama field multipart untuk logo: tebakan (nama resource), ubah di sini kalau beda.
const LOGO_FIELD = "file";

// -> { business_name, instagram, facebook, tiktok, whatsapp, address, google_link, logo_url }
// Belum pernah diisi: semua null (bentuk objek selalu sama). Selalu 200.
export async function fetchBusiness() {
  const res = await api.get("/business");
  return res.data.data;
}

// payload: field yang berubah saja. "" atau null = kosongkan. Server merapikan
// nilainya (mis. "@Hann.Photo" -> "hann.photo"), jadi pakai nilai dari server setelah simpan.
export async function updateBusiness(payload) {
  const res = await api.patch("/business", payload);
  return res.data.data;
}

export async function uploadBusinessLogo(file) {
  const form = new FormData();
  form.append(LOGO_FIELD, file);

  const res = await api.put("/business/logo", form);
  return res.data.data;
}

export async function deleteBusinessLogo() {
  const res = await api.delete("/business/logo");
  return res.data;
}
