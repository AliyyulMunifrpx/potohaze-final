# Get Plans

`GET /api/subscription/plans`

Auth: cookie. Selalu boleh.

Pilihan paket. Halaman bayar dibuka dengan `checkout_url` dari [checkout](checkout.md), jadi frontend **nggak butuh** key apa pun (nggak ada lagi `midtrans.client_key` / `snap_js_url`).

## Response sukses

`200 OK`

```json
{
  "data": {
    "plans": [
      { "code": "PRO_30", "name": "PRO 30 hari", "days": 30, "price": 20000 },
      { "code": "PRO_365", "name": "PRO 365 hari", "days": 365, "price": 200000 }
    ]
  }
}
```

| Field | Arti |
| --- | --- |
| `plans[].code` | dikirim ke [checkout](checkout.md) |
| `plans[].price` | rupiah bulat. Harga yang dipakai saat bayar selalu dari server, angka ini cuma tampilan |

Metode bayar per paket sengaja nggak ditampilkan di sini; user memilihnya di halaman bayar Fintar.
