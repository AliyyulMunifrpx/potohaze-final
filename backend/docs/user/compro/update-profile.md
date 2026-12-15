# PATCH /api/company-profile

**Auth**: cookie. **Plan**: tidak dicek (akun free juga boleh; hanya template PRO yang dibatasi, lihat [overview](../overview.md#template-free-dan-pro-pro_required)).


Ubah draft / template. Minimal satu field. Slug bukan isian compro (diatur di [`PATCH /api/business`](../../business/update-business.md)); mengirim `slug` di sini ditolak 400.

| Field | Keterangan |
|---|---|
| `content` | **menggantikan seluruh draft** (kirim isi lengkap, bukan sebagian). Divalidasi ke schema template |
| `template_id` | ganti template. **Wajib** disertai `content` baru (FE melakukan carry-over field yang sama). Pindah ke template `pro_required` hanya boleh untuk akun trial / PRO aktif (`403 PRO_REQUIRED`) |

Mengubah draft tidak mengubah halaman yang tayang; perlu [publish](publish-profile.md).

**Akun yang turun ke free** dengan compro bertemplate PRO: semua `PATCH` ditolak (`403 PRO_REQUIRED`) **kecuali** yang pindah ke template free (`template_id` template free + `content`). Aturannya: template **hasil** `PATCH` harus boleh dipakai akun ini. Lihat [turun ke free](../overview.md#turun-ke-free-compro-template-pro-mati).

## Response 200

Objek compro (seperti [get-profile.md](get-profile.md)).

## Error

| Status | Code |
|---|---|
| 404 | `COMPANY_PROFILE_NOT_FOUND`, `TEMPLATE_NOT_FOUND` |
| 400 | `COMPANY_PROFILE_INVALID` (`details.errors[]`), `CONTENT_TOO_LARGE`, `ASSET_NOT_FOUND`, pesan validasi (`template_id` tanpa `content`) |
| 403 | `PRO_REQUIRED`: memilih template PRO tanpa trial / PRO aktif, atau compro masih di template PRO saat akun sudah free |
