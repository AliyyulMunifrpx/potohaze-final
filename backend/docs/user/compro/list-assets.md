# GET /api/company-profile/assets

**Auth**: cookie. **Plan**: tidak dicek.


Galeri foto milik user, terbaru dulu (maks 100).

```json
{ "data": [ { "id": "uuid", "url": "https://.../compro-assets/<user>/<id>.png", "content_type": "image/png", "size": 183204, "created_at": "..." } ] }
```
