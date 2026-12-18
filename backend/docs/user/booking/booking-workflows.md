# Tahap kerja per booking

Daftar tahap sebuah booking (dari template + custom), urut menurut **urutan di booking itu**. Konsep dan aturan plan: [overview](overview.md).

Bentuk satu tahap (dipakai semua endpoint di bawah):

```json
{
  "id": "uuid-workflow-booking",
  "name": "Editing",
  "order": 2,
  "is_custom": false,
  "deadline": "2026-12-05T10:00:00.000Z",
  "finish_at": null,
  "workflow": { "id": "uuid", "name": "Editing", "order": 2 }
}
```

- `id`: id baris tahap **di booking ini** (dipakai di PATCH / DELETE). Bukan id template.
- `name`: nama yang ditampilkan. Bisa beda dari `workflow.name` kalau tahap diganti namanya di booking ini; untuk tahap custom ini satu-satunya nama.
- `order`: urutan di booking ini. Bukan `workflow.order`.
- `is_custom: true` -> `workflow: null`.
- "Selesai" = `finish_at` tidak null.

## GET /api/bookings/:id/workflows

Semua tahap booking, urut `order`.

```json
{
  "data": [
    {
      "id": "…",
      "name": "Seleksi foto",
      "order": 1,
      "is_custom": false,
      "deadline": null,
      "finish_at": "2026-12-02T01:00:00.000Z",
      "workflow": { "id": "…", "name": "Seleksi foto", "order": 1 }
    },
    {
      "id": "…",
      "name": "Cetak album",
      "order": 2,
      "is_custom": true,
      "deadline": "2026-12-09T05:00:00.000Z",
      "finish_at": null,
      "workflow": null
    }
  ]
}
```

Error: `404 BOOKING_NOT_FOUND`.

## POST /api/bookings/:id/workflows : tambah tahap custom

**Plan**: trial / PRO (`403 PRO_REQUIRED` untuk free).

Menambah tahap yang hanya ada di booking ini. **Selalu di urutan paling akhir** booking itu (setelah tahap yang tersisa): kalau template punya 6 tahap dan booking sudah menghapus tahap 5 dan 6, tahap custom menjadi nomor 5, bukan 7. Urutannya bisa diubah lewat [PUT order](#put-apibookingsidworkflowsorder--urutkan-ulang).

| Field      | Tipe                        | Wajib | Keterangan                 |
| ---------- | --------------------------- | ----- | -------------------------- |
| `name`     | string                      | ya    | 1 – 100 karakter (di-trim) |
| `deadline` | ISO 8601 + offset \| `null` | tidak |                            |

Response **201**:

```json
{
  "data": {
    "booking_status": "CONFIRMED",
    "step": {
      "id": "…",
      "name": "Cetak album",
      "order": 5,
      "is_custom": true,
      "deadline": null,
      "finish_at": null,
      "workflow": null
    },
    "steps": [
      /* daftar lengkap terbaru, bentuk sama dengan GET */
    ]
  }
}
```

- Tahap baru belum selesai, jadi booking `COMPLETED` **dibuka lagi** ke `CONFIRMED` (`booking_status` memberitahu hasilnya). Status lain tidak berubah.
- Booking `CANCELLED` ditolak (`409 BOOKING_CANCELLED`).
- Maksimal 50 tahap per booking (`400 TOO_MANY_STEPS`, `details.max`).

## PUT /api/bookings/:id/workflows/order : urutkan ulang

**Plan**: trial / PRO. Hanya mengubah urutan booking ini; template dan booking lain tidak terpengaruh.

Kirim **semua** id tahap booking dari yang pertama sampai terakhir:

```json
{ "ids": ["uuid-c", "uuid-a", "uuid-b"] }
```

Harus persis sama dengan himpunan tahap booking itu: tidak boleh kurang, lebih, duplikat, atau id dari booking lain (`400 STEP_ORDER_MISMATCH`). Response 200: `{ "data": { "steps": [ … ] } }`, `order` sudah dinomori ulang 1..n.

Mengubah urutan mengubah "tahap sekarang" (tahap pertama yang belum selesai menurut urutan baru), jadi kartu booking di pipeline bisa pindah kolom. Status booking tidak berubah.

## PATCH /api/bookings/:id/workflows/:workflowBookingId

Isi / ubah satu tahap. Kirim hanya field yang berubah (minimal satu).

| Field       | Tipe                        | Keterangan                                                                                                                                                                                            |
| ----------- | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `deadline`  | ISO 8601 + offset \| `null` | `null` = kosongkan. Semua plan                                                                                                                                                                        |
| `finish_at` | ISO 8601 + offset \| `null` | isi = tahap selesai; `null` = batal selesai. Semua plan                                                                                                                                               |
| `name`      | string 1–100 \| `null`      | ganti nama tahap **di booking ini saja**. `null` = kembali ke nama template. Tahap **dari template**: trial / PRO. Tahap **custom**: semua plan, tapi nama wajib (`null` -> `400 STEP_NAME_REQUIRED`) |

```json
{ "finish_at": "2026-12-06T01:00:00Z" }
```

Response 200: satu tahap (bentuk di atas) ditambah `skipped`:

```json
{
  "data": {
    "id": "uuid-tahap-3",
    "name": "Cetak",
    "order": 3,
    "is_custom": false,
    "deadline": null,
    "finish_at": "2026-12-06T01:00:00.000Z",
    "workflow": { "id": "uuid", "name": "Cetak", "order": 3 },
    "skipped": [
      {
        "id": "uuid-tahap-1",
        "name": "Seleksi foto",
        "order": 1,
        "is_custom": false,
        "deadline": null,
        "finish_at": "2026-12-06T05:00:00.000Z",
        "workflow": { "id": "uuid", "name": "Seleksi foto", "order": 1 }
      }
    ]
  }
}
```

Kalau satu request berisi `name` untuk tahap template dan akun free, **seluruh request ditolak** (`403 PRO_REQUIRED`), `deadline` / `finish_at` di request yang sama juga tidak tersimpan.

### Lompat tahap

Menandai satu tahap selesai padahal tahap sebelumnya belum selesai **otomatis menyelesaikan tahap sebelumnya itu** juga, dengan `finish_at` = waktu server saat itu. "Sebelumnya" = urutan **di booking ini** (`order`), termasuk tahap custom.

- Berlaku saat tahap **baru ditandai selesai** (`finish_at` sebelumnya `null`, sekarang diisi).
- Tahap sebelumnya yang sudah selesai tidak disentuh; tahap sesudahnya tidak disentuh.
- `skipped` = tahap yang ikut diselesaikan, urut `order`; `[]` kalau tidak ada.
- **Tidak** memicu lompat: mengubah waktu tahap yang sudah selesai, `finish_at: null`, dan perubahan `deadline` / `name` saja.
- Semua dalam satu transaksi dengan status booking.

**Status booking ikut berubah** kalau `finish_at` diubah ([aturan](../pipeline/overview.md#selesai--booking-completed)): semua tahap selesai (termasuk custom) -> `PENDING_DP` / `CONFIRMED` jadi `COMPLETED`; `finish_at` dikosongkan pada booking `COMPLETED` -> `CONFIRMED`. Response tidak membawa status booking; ambil ulang `GET /api/bookings/:id` bila perlu.

## DELETE /api/bookings/:id/workflows/:workflowBookingId : hapus tahap

Menghapus tahap dari **booking ini saja**; template dan booking lain tidak berubah.

- Tahap **dari template**: trial / PRO (`403 PRO_REQUIRED` untuk free). Tahap yang dihapus tidak bisa dikembalikan ke booking itu (tidak ada "restore"). Kalau perlu, tambahkan sebagai tahap custom.
- Tahap **custom**: semua plan (merapikan data setelah turun ke free).
- Urutan tahap yang tersisa tidak dinomori ulang (boleh ada lubang; urutan relatif tetap).
- Status: kalau tahap yang tersisa selesai semua, booking `PENDING_DP` / `CONFIRMED` jadi `COMPLETED` (hanya ke arah selesai; tidak pernah membuka lagi booking `COMPLETED`). Kalau semua tahap dihapus, status tidak berubah (booking tanpa tahap tidak dianggap selesai).

Response 200:

```json
{
  "data": {
    "booking_status": "COMPLETED",
    "steps": [
      /* daftar lengkap terbaru */
    ]
  }
}
```

## Error

| Status | Code                                                   | Di endpoint                                                                      |
| ------ | ------------------------------------------------------ | -------------------------------------------------------------------------------- |
| 404    | `BOOKING_NOT_FOUND`                                    | semua                                                                            |
| 404    | `WORKFLOW_BOOKING_NOT_FOUND`                           | PATCH, DELETE (id tidak ada di booking itu)                                      |
| 403    | `PRO_REQUIRED`                                         | POST, PUT order, DELETE tahap template, PATCH `name` pada tahap template         |
| 403    | `PLAN_NOT_SELECTED` / `TRIAL_EXPIRED` / `PLAN_EXPIRED` | semua yang menulis                                                               |
| 400    | `TOO_MANY_STEPS`                                       | POST                                                                             |
| 400    | `STEP_ORDER_MISMATCH`                                  | PUT order                                                                        |
| 400    | `STEP_NAME_REQUIRED`                                   | PATCH (`name: null` pada tahap custom)                                           |
| 409    | `BOOKING_CANCELLED`                                    | POST                                                                             |
| 400    | pesan validasi                                         | offset zona waktu hilang, field asing, body kosong, nama kosong / > 100 karakter |
