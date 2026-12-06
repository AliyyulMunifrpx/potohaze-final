# PATCH /api/customers/:id

**Auth**: cookie. **Plan**: butuh trial / PRO aktif.

Semua field opsional, minimal satu. `""` / `null` mengosongkan field opsional (`name` tidak bisa dikosongkan).

```json
{ "instagram": "siti.baru", "note": "" }
```

Response: sama dengan [detail.md](detail.md). Booking lama **tidak** ikut berubah (nama / WA / asal klien di booking adalah salinan).

Error: `400` validasi / body kosong, `404 CUSTOMER_NOT_FOUND`, `409 CUSTOMER_WHATSAPP_EXISTS` (nomor sudah dipakai klien lain; `details.customer_id` menunjuk klien itu, bisa untuk tawaran "gabung / pakai klien itu").
