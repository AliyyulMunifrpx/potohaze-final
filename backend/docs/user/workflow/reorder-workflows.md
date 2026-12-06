# PUT /api/workflows/order

Atur ulang urutan. Kirim **semua** id tahap milik user dari yang pertama sampai terakhir.

## Body

```json
{ "ids": ["uuid-c", "uuid-a", "uuid-b"] }
```

Harus persis sama dengan himpunan tahap user: tidak boleh kurang, lebih, duplikat, atau id milik user lain.

## Response 200

Daftar terbaru (bentuk sama dengan list), `order` sudah 1..n sesuai urutan kiriman.

## Error

| Status | Code                                                   |
| ------ | ------------------------------------------------------ |
| 400    | `WORKFLOW_ORDER_MISMATCH`                              |
| 400    | pesan validasi (id bukan UUID, duplikat, array kosong) |
| 403    | `PLAN_*`                                               |

Tips FE: update urutan di UI dulu (optimistic), kirim PUT, kalau error kembalikan.
