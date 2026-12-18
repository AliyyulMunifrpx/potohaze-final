# Pipeline (papan tahap pengerjaan)

Tampilan kanban: satu **kolom per tahap template** milik user, isinya **booking yang sedang berada di tahap itu**, ditambah satu kolom **"Tahap khusus"** di ujung kanan untuk booking yang sedang di tahap custom. Papan menunjukkan _booking apa saja yang sedang di proses ini_, bukan urutan tahap per booking. Booking dipindah antar kolom dengan drag and drop, boleh loncat (1 langsung ke 3) atau mundur, tidak harus urut. Filter (tanggal, nama pembooking, jenis workflow) dikerjakan di frontend dari data yang sama.

| Method | URL                                | Doc                                |
| ------ | ---------------------------------- | ---------------------------------- |
| GET    | `/api/pipeline`                    | [get-pipeline.md](get-pipeline.md) |
| PUT    | `/api/pipeline/bookings/:id/stage` | [move-booking.md](move-booking.md) |

## Tidak ada kolom "status" baru

Posisi booking **diturunkan dari data workflow yang sudah ada** (`finish_at` per tahap, lihat [workflow](../workflow/overview.md)); tidak ada field status baru di database.

- **Tahap sekarang** = tahap pertama (menurut urutan **di booking itu**, termasuk tahap custom) yang `finish_at`-nya masih kosong. Kalau itu tahap template, kolomnya = kolom tahap itu; kalau tahap custom, booking ada di kolom **Tahap khusus**.
- Tahap sebelumnya yang selesai = `DONE`, tahap sekarang = `IN_PROGRESS` ("sedang dikerjakan"), sisanya `PENDING`.
- Jadi saat tahap 1 selesai (`finish_at` diisi, lewat form booking maupun lewat drag and drop), tahap 2 **otomatis** menjadi "sedang dikerjakan" dan booking pindah ke kolom tahap 2.
- Booking yang menghapus tahap tertentu dari daftarnya tidak punya kartu di kolom tahap itu; kartunya ada di tahap berikutnya yang belum selesai.
- Halaman tracking publik memakai aturan yang sama (`steps[].status`: `DONE` / `IN_PROGRESS` / `PENDING`) atas daftar tahap booking itu sendiri, jadi klien melihat tahap yang sedang jalan, termasuk tahap custom.
- Semua tahap selesai: booking **otomatis berstatus `COMPLETED`** dan pindah ke kolom "Selesai" (lihat di bawah). Booking `CANCELLED` tidak punya tahap "sedang dikerjakan".

## Selesai = booking COMPLETED

Status booking mengikuti tahap workflow (aturan ini sama di semua jalur: pipeline, form workflow booking, hapus tahap, ubah status manual):

| Kejadian                                                                                     | Status booking                                                                              |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Semua tahap booking selesai, status `PENDING_DP` / `CONFIRMED`                               | jadi **`COMPLETED`**                                                                        |
| Ada tahap yang dibuka lagi (geser mundur / `finish_at` dikosongkan) pada booking `COMPLETED` | kembali ke **`CONFIRMED`** (walau asalnya `PENDING_DP`)                                     |
| `INQUIRY` / `CANCELLED`                                                                      | **tidak pernah** diubah otomatis                                                            |
| Booking tanpa baris tahap (user belum punya workflow)                                        | tidak dianggap "semua selesai"                                                              |
| Ubah deadline saja                                                                           | tidak mempengaruhi status                                                                   |
| Ubah status manual jadi `COMPLETED` padahal ada tahap belum selesai                          | dihormati; baru berubah lagi kalau `finish_at` salah satu tahap diubah                      |
| Tambah tahap **template** baru                                                               | booking `COMPLETED` **tetap** `COMPLETED` (tidak ikut mendapat tahap baru)                  |
| Tambah tahap **custom** ke satu booking (trial / PRO)                                        | booking `COMPLETED` **dibuka lagi** ke `CONFIRMED` (ada tahap yang belum selesai)           |
| Tahap custom yang belum selesai                                                              | menahan booking agar tidak `COMPLETED`; `Selesai` / drag ke "Selesai" ikut menyelesaikannya |

Tombol di kartu (FE): di kolom tahap terakhir **"Selesai"**; di kolom lain **"Langsung selesai"** (melewati sisa tahap). Keduanya sama di backend: `PUT /pipeline/bookings/:id/stage` dengan `workflow_id: null`. Kartu di kolom "Selesai" bisa digeser balik ke tahap mana pun untuk membatalkan (status kembali `CONFIRMED`).

Kolom "Selesai" hanya menampilkan **maksimal 10** booking `COMPLETED` yang tahap terakhirnya selesai dalam **7 hari terakhir**, paling baru dulu. Total semua booking `COMPLETED` tetap ada di `finished.count`. Waktu selesai = `finish_at` terbesar dari tahap booking itu; kalau user mengisi `finish_at` dengan tanggal lama (di form workflow), booking itu nggak muncul di kolom ini. Batasnya di `src/config/pipeline.js` (`FINISHED_WINDOW_DAYS`, `FINISHED_LIMIT`).

## Kolom "Tahap khusus"

`custom` di response `GET /api/pipeline`: booking yang tahap sekarangnya **custom**. Satu kolom saja (tahap custom tiap booking bisa berbeda-beda dan tidak punya identitas yang sama antar booking, jadi tidak dibuatkan kolom per nama).

- Kartu menampilkan `step_name` (nama tahap custom itu).
- **Bukan tujuan drop**: tidak ada tahap yang bisa dituju lewat kolom ini. Kartu di dalamnya **bisa diseret keluar** ke kolom tahap template.
- Menyeret kartu ke kolom tahap template yang **sudah dihapus dari booking itu** ditolak: `409 STEP_NOT_IN_BOOKING`. FE menampilkan pesan semacam "booking ini tidak memiliki tahap ini" dan mengembalikan kartu ke kolom asal.
- Booking yang tahap sekarangnya tahap template yang diganti nama di booking itu tetap berada di kolom tahap template-nya; `step_name` berisi nama barunya.

## Booking yang tampil

Kolom tahap hanya berisi booking berstatus `PENDING_DP` dan `CONFIRMED` (sama dengan "Edit berlangsung" di dashboard): calon klien (`INQUIRY`) dan `CANCELLED` tidak masuk papan, `COMPLETED` hanya tampil di kolom "Selesai". Diatur di `src/config/pipeline.js` (`PIPELINE_STATUSES`).

## Deadline dan sisa hari

Tiap kartu membawa `deadline` **tahap tempat dia berada** (`workflowBooking.deadline`, bukan deadline booking keseluruhan) dan `days_left` = selisih hari kalender dari hari ini menurut zona waktu user:

| `days_left` | Arti                                  |
| ----------- | ------------------------------------- |
| `2`         | 2 hari lagi                           |
| `0`         | deadline hari ini                     |
| `-3`        | terlambat 3 hari (`is_overdue: true`) |
| `null`      | deadline tahap itu belum diisi        |

Zona waktu: `?tz=` > zona akun (`user.timezone`) > `Asia/Jakarta`, sama seperti dashboard. FE menyusun teksnya ("2 hari lagi", "terlambat 3 hari", "hari ini").

## Plan

`GET` boleh selama login. Memindah booking (`PUT`) adalah tulis, jadi butuh trial / PRO aktif (`PLAN_NOT_SELECTED`, `TRIAL_EXPIRED`, `PLAN_EXPIRED`), sama seperti endpoint workflow lain.

## Error code

| Status | Code                  | Arti                                                                                      |
| ------ | --------------------- | ----------------------------------------------------------------------------------------- |
| 404    | `BOOKING_NOT_FOUND`   | booking tidak ada / bukan milik user                                                      |
| 404    | `WORKFLOW_NOT_FOUND`  | tahap tujuan tidak ada / bukan milik user                                                 |
| 409    | `STEP_NOT_IN_BOOKING` | tahap tujuan sudah dihapus dari booking itu (sebelumnya `404 WORKFLOW_BOOKING_NOT_FOUND`) |
| 409    | `BOOKING_CANCELLED`   | booking dibatalkan tidak bisa dipindah                                                    |
| 400    | pesan validasi Joi    | `tz` tidak valid, id salah, `workflow_id` hilang                                          |
| 403    | `PLAN_*`              | (PUT) plan tidak aktif                                                                    |
