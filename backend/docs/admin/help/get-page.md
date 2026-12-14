# GET /api/admin/help/pages/:id

**Auth**: cookie, role `SUPER_ADMIN`.

Satu halaman lengkap dengan `blocks` (blok `image` membawa `url`). Hasilnya boleh dikirim balik apa adanya lewat [PATCH](update-page.md).

Error: `404 HELP_PAGE_NOT_FOUND`, `400` (id bukan uuid).
