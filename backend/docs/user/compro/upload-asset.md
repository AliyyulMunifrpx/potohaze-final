# POST /api/company-profile/assets

**Auth**: cookie. **Plan**: tidak dicek (akun free juga boleh; hanya template PRO yang dibatasi, lihat [overview](../overview.md#template-free-dan-pro-pro_required)).


Upload satu foto (logo, foto sampul, galeri). Kirim `multipart/form-data` dengan field **`file`**.

```js
const fd = new FormData();
fd.append("file", file);
const { data } = await api.post("/company-profile/assets", fd); // jangan set Content-Type manual
// data.data = { id, url, ... } -> simpan data.data.id di field bertipe image
```

- Format: JPEG, PNG, WebP (dicek dari isi file). SVG / GIF ditolak.
- Maks 5 MB, maks 100 foto per user. Disarankan kompres di FE dulu (lebar maks ~2000 px).

## Response 201

```json
{ "data": { "id": "uuid", "url": "https://...", "content_type": "image/png", "size": 183204, "created_at": "..." } }
```

## Error

| Status | Code |
|---|---|
| 400 | `ASSET_FILE_REQUIRED`, `ASSET_INVALID_TYPE` (`details.allowed`), `ASSET_LIMIT_REACHED` (`details.max`), `UPLOAD_FAILED` |
| 413 | `ASSET_TOO_LARGE` (`details.max_bytes`) |
| 502 | `STORAGE_ERROR` |
