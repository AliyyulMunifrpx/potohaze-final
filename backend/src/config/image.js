// Semua gambar yang diunggah dikecilkan dan diubah ke WebP di server (lib/image-process.js).
// `max` = sisi terpanjang dalam piksel. Gambar DIMUAT di dalam kotak max x max (tidak dipotong, tidak diperbesar,
// rasio tetap). `quality` = kualitas WebP (1-100).
export const IMAGE_PROFILES = Object.freeze({
  avatar: { max: 512, quality: 80 }, // foto profil, tampil kecil
  logo: { max: 1000, quality: 90 }, // logo bisnis (gambar datar / teks, kualitas dinaikkan supaya tepi tetap tajam)
  compro: { max: 2000, quality: 80 }, // foto di compro (hero / background tampil lebar)
  collage: { max: 2000, quality: 85 }, // aset template kolase (dirender ulang di FE jadi gambar IG)
  help: { max: 1600, quality: 85 }, // screenshot halaman bantuan (teks harus tetap terbaca)
});

// Pengaman "gambar bom": file kecil tapi pikselnya sangat banyak (mis. PNG 30000x30000) menghabiskan memori saat didekode.
export const MAX_INPUT_PIXELS = 40_000_000;
