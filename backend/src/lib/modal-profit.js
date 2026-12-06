// Modal booking = jumlah semua item modal. Keuntungan = total harga booking (paket + biaya tambahan) - total modal.
// Dihitung dari harga booking, bukan dari uang yang sudah dibayar. Tidak ada batas bawah: kalau modal lebih besar
// dari harga booking, profit negatif (rugi).
export function profitFields(totalPrice, totalModal) {
  const modal = totalModal ?? 0;
  return { total_modal: modal, profit: totalPrice - modal };
}
