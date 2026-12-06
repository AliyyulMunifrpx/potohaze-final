// Status DP, dihitung (tidak disimpan):
//   dp_amount        DP yang diminta (kolom booking.dp_amount), null = belum ditentukan
//   dp_paid          jumlah pembayaran bertipe DP
//   dp_remaining     max(0, diminta - dibayar), null kalau dp_amount belum ditentukan
//   dp_is_paid_off   true kalau dp_remaining = 0, null kalau dp_amount belum ditentukan
// Hanya pembayaran bertipe DP yang dihitung; pembayaran INSTALLMENT / FULL tidak.
export function dpFields(dpAmount, dpPaid) {
  const paid = dpPaid ?? 0;
  if (dpAmount === null || dpAmount === undefined) {
    return { dp_amount: null, dp_paid: paid, dp_remaining: null, dp_is_paid_off: null };
  }
  const remaining = Math.max(0, dpAmount - paid);
  return { dp_amount: dpAmount, dp_paid: paid, dp_remaining: remaining, dp_is_paid_off: remaining === 0 };
}

// Sisa tagihan dipecah dua (dihitung, tidak disimpan):
//   remaining              sisa total = total_price - semua pembayaran (DP + cicilan + lunas)
//   remaining_dp           sisa DP = max(0, dp_amount - pembayaran bertipe DP); 0 kalau dp_amount belum ditentukan
//   remaining_installment  sisa selain DP = max(0, remaining - remaining_dp)
// Sejak cicilan / pelunasan dibatasi jatah (total_price - dp_amount), remaining = remaining_dp + remaining_installment
// selalu berlaku untuk data baru. Data lama yang melebihi jatah tetap dihitung dengan rumus ini (nggak pernah minus).
export function remainingFields(totalPrice, dpAmount, paid, dpPaid) {
  const remaining = totalPrice - paid;
  const remainingDp = dpAmount === null || dpAmount === undefined ? 0 : Math.max(0, dpAmount - (dpPaid ?? 0));
  return {
    remaining,
    remaining_dp: remainingDp,
    remaining_installment: Math.max(0, remaining - remainingDp),
  };
}
