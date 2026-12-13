// Nomor invoice diturunkan (tidak disimpan) dari 8 karakter terakhir id booking.
//   invoice booking   : INV-7QZ4K9XM
//   kuitansi payment  : INV-7QZ4K9XM-001  (awalan sama, ditambah payment_no)
// Dipakai endpoint invoice (booking dan per pembayaran) dan template chat ({no_nota}).
export const bookingInvoiceNumber = (bookingId) => `INV-${bookingId.slice(-8).toUpperCase()}`;
export const invoiceNumber = (bookingId, paymentNo) => `${bookingInvoiceNumber(bookingId)}-${paymentNo}`;
