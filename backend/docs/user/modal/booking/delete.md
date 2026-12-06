# DELETE /api/bookings/:id/modal/:itemId

**Auth**: cookie. Semua akun boleh.

Hapus item modal dari booking ini. Response 200: seluruh modal terbaru (`items` + `summary`).

Error: `404 BOOKING_NOT_FOUND`, `404 MODAL_ITEM_NOT_FOUND`.
