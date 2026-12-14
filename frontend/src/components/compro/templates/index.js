// Taruh di components/compro/templates/index.js
// Daftar komponen tampilan per template, dipilih lewat `template.key` dari API publik.
// Template baru: bikin komponennya (menerima { content, assets }), lalu daftarkan key-nya di sini.

import MinimalisProfile from "./minimalis-profile.jsx";

export const COMPRO_TEMPLATES = {
  minimalist: MinimalisProfile,
};
