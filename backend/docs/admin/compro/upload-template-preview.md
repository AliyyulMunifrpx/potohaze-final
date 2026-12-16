# PUT /api/admin/compro-templates/:id/preview

**Auth**: cookie, role `SUPER_ADMIN`.

Upload gambar pratinjau template dari komputer. `preview_url` template otomatis diisi dengan URL file yang di-upload. Cara lama (isi `preview_url` manual dengan URL) tetap bisa lewat [PATCH](update-template.md).

## Request

`multipart/form-data`, satu field **`file`**.

```js
const fd = new FormData();
fd.append("file", fileInput.files[0]);
await fetch(`/api/admin/compro-templates/${id}/preview`, {
  method: "PUT",
  body: fd,
  credentials: "include",
});
// jangan set header Content-Type sendiri, biar browser mengisi boundary-nya
```

- Format: JPG, PNG, WebP (dicek dari isi file, bukan dari nama / ekstensi).
- Maks 5 MB.

## Response 200

Objek template terbaru; `preview_url` berisi URL baru.

## Perilaku

- File disimpan di bucket compro (`COMPRO_BUCKET`) pada path `templates/<id>/<uuid>.<ext>`.
- Upload baru **menggantikan** pratinjau lama; file lama hasil upload dihapus dari storage.
- Kalau pratinjau lama adalah URL manual (bukan hasil upload), file di storage tidak disentuh.
- `PATCH` dengan `preview_url` lain / `""`, atau `DELETE` template, juga menghapus file hasil upload yang tidak terpakai lagi. Hapus file dilakukan best effort: kalau gagal, request tetap sukses dan paling banyak tersisa satu file yatim.

## Error

| Status | Kode                  | Sebab                                |
| ------ | --------------------- | ------------------------------------ |
| 400    | `ASSET_FILE_REQUIRED` | tidak ada file                       |
| 400    | `ASSET_INVALID_TYPE`  | isi file bukan JPG/PNG/WebP          |
| 400    | `UPLOAD_FAILED`       | multipart rusak / field bukan `file` |
| 404    | `TEMPLATE_NOT_FOUND`  |                                      |
| 413    | `ASSET_TOO_LARGE`     | lebih dari 5 MB                      |
| 502    | `STORAGE_ERROR`       | Supabase Storage gagal               |
