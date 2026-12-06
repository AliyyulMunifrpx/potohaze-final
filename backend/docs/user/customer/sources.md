# GET /api/customers/sources

**Auth**: cookie. **Plan**: tidak dicek.

Asal klien yang pernah dipakai beserta jumlah klien, terbanyak dulu. Buat saran autocomplete di form, sekaligus melihat dari mana klien paling banyak datang.

```json
{ "data": [{ "source": "Instagram", "count": 12 }, { "source": "Teman", "count": 5 }] }
```

Klien tanpa asal klien tidak dihitung.
