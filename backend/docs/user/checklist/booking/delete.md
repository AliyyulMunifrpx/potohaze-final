# DELETE /api/bookings/:id/checklist/:itemId

**Auth**: cookie. **Plan**: TRIAL/ACTIVE (tulis).

Hapus item dari booking ini saja (template dan booking lain tidak terpengaruh).

Response 200: seluruh checklist terbaru (`items` + `summary`).

Error: `404 BOOKING_NOT_FOUND`, `404 CHECKLIST_ITEM_NOT_FOUND`, `403 PLAN_*`.
