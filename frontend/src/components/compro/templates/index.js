// Taruh di components/compro/templates/index.js
// Daftar komponen tampilan per template, dipilih lewat `template.key` dari API publik.
// Template baru: bikin komponennya (menerima { content, assets }), lalu daftarkan key-nya di sini.

import FolioProfile from "./folio-profile.jsx";
import HeningProfile from "./hening-profile.jsx";
import JejakProfile from "./jejak-profile.jsx";
import KelabuProfile from "./kelabu-profile.jsx";
import KisahProfile from "./kisah-profile.jsx";
import KotakProfile from "./kotak-profile.jsx";
import LengkungProfile from "./lengkung-profile.jsx";
import PolosProfile from "./polos-profile.jsx";
import RuangProfile from "./ruang-profile.jsx";
import TeduhProfile from "./teduh-profile.jsx";

export const COMPRO_TEMPLATES = {
  folio: FolioProfile,
  hening: HeningProfile,
  kotak: KotakProfile,
  ruang: RuangProfile,
  jejak: JejakProfile,
  kelabu: KelabuProfile,
  lengkung: LengkungProfile,
  kisah: KisahProfile,
  teduh: TeduhProfile,
  polos: PolosProfile,
};
