# Progres workflow per booking

## GET /api/bookings/:id/workflows

Semua tahap booking ini, urut sesuai urutan workflow user.

```json
{
  "data": [
    {
      "id": "uuid-workflow-booking",
      "deadline": "2026-12-05T10:00:00.000Z",
      "finish_at": null,
      "workflow": { "id": "uuid", "name": "Seleksi foto", "order": 1 }
    }
  ]
}
```

`id` di level atas adalah id baris progres (dipakai di PATCH). Status "selesai" = `finish_at` tidak null.

Error: `404 BOOKING_NOT_FOUND`.

## PATCH /api/bookings/:id/workflows/:workflowBookingId

Isi / ubah progres satu tahap. Kirim hanya field yang berubah (minimal satu). Link Drive untuk klien memilih foto bukan di sini lagi, lihat [gallery](../gallery/overview.md).

| Field | Tipe | Keterangan |
|---|---|---|
| `deadline` | ISO 8601 + offset \| `null` | `null` = kosongkan |
| `finish_at` | ISO 8601 + offset \| `null` | isi = tahap selesai; `null` = batal selesai |

```json
{ "finish_at": "2026-12-06T01:00:00Z" }
```

Response 200: objek progres (bentuk sama dengan item GET) ditambah `skipped`:

```json
{
  "data": {
    "id": "uuid-tahap-3",
    "deadline": null,
    "finish_at": "2026-12-06T01:00:00.000Z",
    "workflow": { "id": "uuid", "name": "Cetak", "order": 3 },
    "skipped": [
      { "id": "uuid-tahap-1", "deadline": null, "finish_at": "2026-12-06T05:00:00.000Z", "workflow": { "id": "uuid", "name": "Seleksi foto", "order": 1 } },
      { "id": "uuid-tahap-2", "deadline": null, "finish_at": "2026-12-06T05:00:00.000Z", "workflow": { "id": "uuid", "name": "Editing", "order": 2 } }
    ]
  }
}
```

### Lompat tahap

Menandai satu tahap selesai padahal tahap sebelumnya belum selesai **otomatis menyelesaikan tahap sebelumnya itu** juga, dengan `finish_at` = waktu server saat itu (bukan waktu yang dikirim). Frontend nggak perlu lagi mengirim `finish_at` untuk tahap yang dilewati. Aturannya sama dengan [pipeline](../pipeline/move-booking.md) yang di-drag maju ke tahap yang lebih jauh.

- Berlaku saat tahap **baru ditandai selesai** (`finish_at` sebelumnya `null`, sekarang diisi). Tahap sebelumnya = urutan workflow (`order`) lebih kecil.
- Tahap sebelumnya yang **sudah** selesai nggak disentuh, waktunya tetap.
- Tahap sesudahnya nggak disentuh.
- `skipped` = tahap yang ikut diselesaikan, urut `order`; `[]` kalau nggak ada. Kirim hanya `deadline` juga menghasilkan `skipped: []`.
- **Nggak** memicu lompat: mengubah waktu tahap yang sudah selesai, dan `finish_at: null` (batal selesai). Batal selesai nggak membuka tahap lain (beda dengan drag mundur di pipeline yang ikut membuka tahap sesudahnya).
- Semua dalam satu transaksi dengan status booking (di bawah): kalau gagal, nggak ada tahap yang berubah.

**Status booking ikut berubah** kalau `finish_at` diubah ([aturan](../pipeline/overview.md#selesai--booking-completed)): semua tahap selesai (termasuk yang baru dilompati) -> booking `PENDING_DP` / `CONFIRMED` jadi `COMPLETED`; `finish_at` dikosongkan pada booking `COMPLETED` -> kembali `CONFIRMED`. Response tidak membawa status booking, jadi ambil ulang `GET /api/bookings/:id` kalau halaman menampilkannya. Mengubah `deadline` saja tidak mengubah status.

Error:

| Status | Code |
|---|---|
| 404 | `BOOKING_NOT_FOUND` |
| 404 | `WORKFLOW_BOOKING_NOT_FOUND` (id tidak ada di booking itu) |
| 400 | pesan validasi (offset zona waktu hilang, field asing seperti `drive_url`, body kosong) |
| 403 | `PLAN_NOT_SELECTED` / `TRIAL_EXPIRED` / `PLAN_EXPIRED` |
