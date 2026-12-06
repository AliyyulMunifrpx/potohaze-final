# DELETE /api/modal-template/:id

**Auth**: cookie. Semua akun boleh. Menghapus 1 item template menambah sisa kuota akun free sebanyak 1.

Nggak mengubah modal booking yang sudah ada (itu salinan).

Response 200: `{ "data": "OK" }`

Error: `404 MODAL_ITEM_NOT_FOUND`.
