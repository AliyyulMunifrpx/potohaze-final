// Taruh di components/compro/templates/index.js
// Daftar komponen tampilan per template, dipilih lewat `template.key` dari API publik.
// Template baru: bikin komponennya (menerima { content, assets }), lalu daftarkan key-nya di sini.

import BentoProfile from "./bento-profile.jsx";
import BrutalProfile from "./brutal-profile.jsx";
import GlassProfile from "./glassmorph.jsx";
import MajalahProfile from "./majalah-profile.jsx";
import MinimalisProfile from "./minimalis-profile.jsx";
import SinemaProfile from "./sinema-profile.jsx";

export const COMPRO_TEMPLATES = {
  minimalist: MinimalisProfile,
  sinema: SinemaProfile,
  majalah: MajalahProfile,
  glass: GlassProfile,
  bento: BentoProfile,
  brutal: BrutalProfile,
};
