# PATCH /api/company-profile

**Auth**: cookie. **Plan**: tidak dicek (akun free juga boleh; hanya template PRO yang dibatasi, lihat [overview](../overview.md#template-free-dan-pro-pro_required)).


Ubah draft / slug / template. Minimal satu field.

| Field | Keterangan |
|---|---|
| `content` | **menggantikan seluruh draft** (kirim isi lengkap, bukan sebagian). Divalidasi ke schema template |
| `slug` | ganti slug. Kalau sudah tayang, URL publik langsung berubah |
| `template_id` | ganti template. **Wajib** disertai `content` baru (FE melakukan carry-over field yang sama). Pindah ke template `pro_required` hanya boleh untuk akun trial / PRO aktif (`403 PRO_REQUIRED`); mengirim ulang template yang **sama** bukan pemilihan baru |

Mengubah draft tidak mengubah halaman yang tayang; perlu [publish](publish-profile.md).

## Response 200

Objek compro (seperti [get-profile.md](get-profile.md)).

## Error

| Status | Code |
|---|---|
| 404 | `COMPANY_PROFILE_NOT_FOUND`, `TEMPLATE_NOT_FOUND` |
| 409 | `SLUG_TAKEN` |
| 400 | `SLUG_RESERVED`, `COMPANY_PROFILE_INVALID` (`details.errors[]`), `CONTENT_TOO_LARGE`, `ASSET_NOT_FOUND`, pesan validasi (`template_id` tanpa `content`) |
| 403 | `PRO_REQUIRED` |
