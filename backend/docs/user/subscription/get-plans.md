# Get Plans

`GET /api/subscription/plans`

Auth: cookie. Selalu boleh.

Pilihan paket + data publik Midtrans yang dibutuhkan frontend untuk membuka Snap.

## Response sukses

`200 OK`

```json
{
  "data": {
    "plans": [
      { "code": "PRO_30", "name": "PRO 30 hari", "days": 30, "price": 20000 },
      {
        "code": "PRO_365",
        "name": "PRO 365 hari",
        "days": 365,
        "price": 200000
      }
    ],
    "midtrans": {
      "client_key": "SB-Mid-client-xxxx",
      "snap_js_url": "https://app.sandbox.midtrans.com/snap/snap.js",
      "is_production": false
    }
  }
}
```

| Field                  | Arti                                                                                      |
| ---------------------- | ----------------------------------------------------------------------------------------- |
| `plans[].code`         | dikirim ke [checkout](checkout.md)                                                        |
| `plans[].price`        | rupiah bulat. Harga yang dipakai saat bayar selalu dari server, angka ini cuma tampilan   |
| `midtrans.client_key`  | client key (publik) untuk `data-client-key` di `snap.js`. `null` kalau belum diisi di env |
| `midtrans.snap_js_url` | URL `snap.js` sesuai mode (sandbox / production)                                          |

Server key **tidak pernah** dikirim ke frontend.
