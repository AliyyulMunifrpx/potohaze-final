# POST /api/customers

**Auth**: cookie. Semua akun boleh, dengan kuota klien (akun free maksimal **3 klien**, termasuk yang dibuat otomatis lewat booking; trial / PRO tanpa batas).

Hanya `name` yang wajib.

```json
{
  "name": "Siti Aminah",
  "whatsapp": "+62 812-3456-7890",
  "email": "siti@mail.com",
  "instagram": "@siti.foto",
  "address": "Jl. Mawar 1, Yogyakarta",
  "source": "Instagram",
  "organization": "UGM",
  "note": "Suka foto outdoor"
}
```

Response `201`: sama dengan [detail.md](detail.md) (WA sudah dinormalisasi, `stats` nol, `bookings: []`).

Error: `400` validasi, `409 CUSTOMER_WHATSAPP_EXISTS`, `403 CUSTOMER_LIMIT_REACHED` (kuota plan, `details: { resource: "customer", limit: 3, plan: "FREE" }`), `400 CUSTOMER_LIMIT_REACHED` (batas pengaman 10.000, `details: { max }`).

Kuota hanya menahan klien **baru**. Klien yang sudah ada tetap bisa dilihat, diubah, dan dihapus walau jumlahnya melebihi kuota (misal setelah plan turun). Klien yang sudah ada tetap boleh dipakai di booking baru (`customer_id` atau nomor WA yang sama), selama kuota booking masih ada. Lihat [kuota plan](../plan/quota.md).
