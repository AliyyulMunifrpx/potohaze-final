# DELETE /api/checklist-template/:id

**Auth**: cookie. **Plan**: TRIAL/ACTIVE (tulis).

Hapus item template. Checklist booking yang sudah ada tidak berubah (itu salinan).

Response 200: `{ "data": "OK" }`. Error: `404 CHECKLIST_ITEM_NOT_FOUND`, `403 PLAN_*`.
