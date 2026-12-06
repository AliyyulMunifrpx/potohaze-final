# DELETE /api/company-profile

**Auth**: cookie. **Plan**: tidak dicek (akun free juga boleh; hanya template PRO yang dibatasi, lihat [overview](../overview.md#template-free-dan-pro-pro_required)).


Hapus compro (draft + yang tayang). Slug dilepas. Foto di galeri tetap ada dan bisa dipakai lagi.

Response 200: `{ "data": "OK" }`. Error: `404 COMPANY_PROFILE_NOT_FOUND`.
