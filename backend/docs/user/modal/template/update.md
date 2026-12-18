# PATCH /api/modal-template/:id

**Auth**: cookie. Semua akun boleh (nggak kena kuota, termasuk akun free yang template-nya melebihi 7).

Ubah nama dan / atau nominal bawaan. Nggak mengubah modal booking yang sudah ada.

| Field    | Tipe                  | Wajib |
| -------- | --------------------- | ----- |
| `name`   | string 1–150          | tidak |
| `amount` | integer 0–500.000.000 | tidak |

Minimal satu field. Response 200: `{ "data": { "id": "uuid", "name": "Uang bensin", "amount": 60000, "order": 1 } }`

Error: `404 MODAL_ITEM_NOT_FOUND`, pesan validasi (body kosong, nominal negatif / desimal / terlalu besar).
