# GET /api/help

**Auth**: cookie (semua user yang login, tanpa batas plan).

Daftar ringan halaman bantuan yang aktif, urut `sort_order` lalu `title`. FE memanggil sekali dan menyimpannya untuk memutuskan halaman mana yang menampilkan tombol "?".

```json
{ "data": [ { "key": "dashboard", "title": "Dashboard" }, { "key": "booking-detail", "title": "Detail booking" } ] }
```
