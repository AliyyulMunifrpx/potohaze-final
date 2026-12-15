# POST /api/booking-requests/:id/accept

**Auth**: cookie. **Plan**: semua (tunduk pada kuota booking plan: free maks 3).

Membuat **booking sungguhan** (status `INQUIRY`) dari permintaan, lewat jalur yang sama dengan `POST /api/bookings` (semua aturan booking berlaku). Body = field booking yang **belum ada di permintaan**; field yang sama di body menggantikan isi permintaan.

Biasanya wajib dikirim fotografer:

| Field | Keterangan |
|---|---|
| `photographer_name` | wajib |
| `editor_name` | wajib |
| `deadline` | wajib, harus setelah `end_at` |
| `end_at` | wajib **kalau klien tidak mengisi** jam selesai |

Dari permintaan dipakai otomatis: `package_id`, `number_of_people`, `session_type`, `start_at`, `location`, `university_or_agency`, `end_at` dan `note` (kalau ada), nama + WhatsApp klien.

Soal klien:

- Nomor WA belum ada: klien baru dibuat (nama, Instagram, dan asal klien dari form; asal klien bisa diganti lewat `client_source` di body). Permintaan lama yang belum punya `client_source` memakai `"Form booking"`.
- Nomor WA sudah ada: dipakai klien lama. **Data klien lama tidak ditimpa**; Instagram diisi hanya kalau masih kosong, dan asal klien yang sudah terisi tidak berubah.
- Boleh kirim `customer_id` untuk memakai klien tertentu.

Sukses **201**:

```json
{ "data": { "request": { "id": "01J…", "status": "ACCEPTED", "booking_id": "01J…" }, "booking": { "…": "bentuk sama dengan GET /api/bookings/:id" } } }
```

Atomik: booking, klien baru, dan penandaan permintaan satu transaksi. Kalau ada yang gagal (validasi, kuota, balapan dengan proses lain), permintaan tetap `PENDING` dan tidak ada booking/klien yang tersisa. Notifikasi permintaan ikut ditandai dibaca.

| Status | Kode |
|---|---|
| 400 | pesan validasi booking, `INVALID_DEADLINE`, `PACKAGE_INACTIVE`, dst (sama dengan booking biasa) |
| 403 | kode kuota booking (sama dengan booking biasa) |
| 404 | `BOOKING_REQUEST_NOT_FOUND`, `PACKAGE_NOT_FOUND` (paket sudah dihapus: kirim `package_id` pengganti di body) |
| 409 | `REQUEST_NOT_PENDING` (sudah diterima/ditolak, termasuk balapan) |
