# POST /api/company-profile/unpublish

**Auth**: cookie. **Plan**: tidak dicek (akun free juga boleh; hanya template PRO yang dibatasi, lihat [overview](../overview.md#template-free-dan-pro-pro_required)).


Turunkan halaman publik (endpoint publik jadi 404). Draft dan salinan tayang tetap tersimpan; `publish` lagi untuk menayangkan kembali.

Response 200: objek compro dengan `is_published: false`. Error: `404 COMPANY_PROFILE_NOT_FOUND`.
