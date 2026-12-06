# POST /api/bookings/:id/modal/apply-template

**Auth**: cookie. Semua akun boleh, **termasuk free** (nggak kena kuota).

Tambahkan item template yang **belum ada** di booking ini, dengan nominal bawaan template, di urutan paling akhir. Pencocokan lewat **nama**, tanpa beda huruf besar / kecil (spasi di pinggir diabaikan). Item yang sudah ada **tidak** diubah, dihapus, atau ditimpa nominalnya.

Tanpa body. Response 200: seluruh modal terbaru + jumlah yang ditambahkan:

```json
{
  "data": {
    "items": [ { "id": "uuid", "name": "Uang bensin", "amount": 50000, "order": 1 } ],
    "summary": { "total_price": 500000, "total_modal": 50000, "profit": 450000 },
    "added": 1
  }
}
```

`added: 0` kalau semua item template sudah ada.

Error: `404 BOOKING_NOT_FOUND`, `400 MODAL_LIMIT_REACHED` (hasil gabungan melebihi batas pengaman 100, `details.max`).
