// Taruh sebagai lib/to-list.js
// Hook daftar bisa mengembalikan bentuk yang berbeda-beda tergantung cara `request()`-nya membuka respons:
//   [..]  |  { data: [..] }  |  { items: [..] }  |  { data: { items: [..] } }
// Fungsi ini menyeragamkannya jadi array supaya halaman tidak kosong hanya karena beda bentuk.
export function toList(value) {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.items)) return value.items;
  if (Array.isArray(value?.data?.items)) return value.data.items;
  return [];
}
