# PUT /api/workflows/order

Atur ulang urutan **template**. Kirim **semua** id tahap milik user dari yang pertama sampai terakhir.

> **Hanya berlaku untuk booking baru.** Tiap booking menyimpan urutannya sendiri (disalin saat booking dibuat), jadi booking yang sudah ada **tidak ikut berubah**. FE sebaiknya menampilkan pemberitahuan saat user mengurutkan template, misalnya: "Urutan baru berlaku untuk booking berikutnya. Booking yang sudah ada tetap memakai urutan lamanya (bisa diurutkan per booking)." Urutan per booking: [booking-workflows.md](booking-workflows.md#put-apibookingsidworkflowsorder--urutkan-ulang).

## Body

```json
{ "ids": ["uuid-c", "uuid-a", "uuid-b"] }
```

Harus persis sama dengan himpunan tahap user: tidak boleh kurang, lebih, duplikat, atau id milik user lain.

## Response 200

Daftar terbaru (bentuk sama dengan list), `order` sudah 1..n sesuai urutan kiriman.

## Error

| Status | Code |
|---|---|
| 400 | `WORKFLOW_ORDER_MISMATCH` |
| 400 | pesan validasi (id bukan UUID, duplikat, array kosong) |
| 403 | `PLAN_*` |

Tips FE: update urutan di UI dulu (optimistic), kirim PUT, kalau error kembalikan.
