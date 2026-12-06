// Nomor invoice diturunkan (tidak disimpan): 8 karakter terakhir id booking + payment_no.
// Contoh: INV-7QZ4K9XM-001. Dipakai endpoint invoice dan template chat ({no_nota}).
export const invoiceNumber = (bookingId, paymentNo) => `INV-${bookingId.slice(-8).toUpperCase()}-${paymentNo}`;
