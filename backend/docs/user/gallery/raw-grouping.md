# Kelompokkan RAW sesuai pilihan klien (frontend)

Setelah klien memilih foto (`gallery.selection.items`), fotografer bisa mengumpulkan file RAW yang cocok dari harddisk ke satu folder baru. **Tidak ada perubahan backend dan tidak ada yang diunggah**: file dibaca dan disalin langsung di komputer fotografer lewat File System Access API. Backend hanya menyediakan daftar nama foto pilihan klien, yang sudah ada di `GET /api/bookings/:id/gallery` → `selection.items[]` (`{ id, name }`).

File modul: `src/lib/raw-grouping.ts` (taruh di project frontend, tanpa dependensi).

## Syarat dan batasan

- Chrome / Edge **desktop** (Chromium), halaman harus **HTTPS** (atau localhost). Firefox, Safari, dan HP tidak punya `showDirectoryPicker`.
- Fotografer harus mengizinkan akses folder setiap sesi. Folder sumber dibuka **read-only**, folder tujuan **read-write**.
- Pilih folder tujuan yang bukan folder sistem (Chrome menolak Desktop, Documents, Downloads secara langsung; pilih subfolder di dalamnya).
- Browser tanpa API ini: pakai `<input type="file" webkitdirectory>` + `entriesFromFileList()`. Hanya bisa **mencocokkan dan menampilkan laporan**, tidak bisa menyalin. Pakai `isFileSystemAccessSupported()` untuk memilih jalur.

## Alur

```ts
import {
  isFileSystemAccessSupported,
  pickSourceDirectory,
  pickDestinationDirectory,
  scanDirectory,
  matchSelection,
  summarize,
  buildReport,
  buildFolderName,
  ensureSubfolder,
  copyMatches,
} from "@/lib/raw-grouping";

async function groupRaw(
  selection: { id: string; name: string }[],
  clientName: string,
) {
  const source = await pickSourceDirectory(); // null = dialog ditutup
  if (!source) return;
  const entries = await scanDirectory(source, { onProgress: setScanProgress });
  const match = matchSelection(selection, entries);
  // tampilkan summarize(match) + buildReport(match) dulu; lanjut kalau fotografer setuju

  const parent = await pickDestinationDirectory();
  if (!parent) return;
  const folder = await ensureSubfolder(
    parent,
    buildFolderName([clientName, "Pilihan klien"]),
  );
  const result = await copyMatches(folder, match, {
    signal: abort.signal,
    onProgress: setCopyProgress,
  });
  // result: { copied, skippedExisting, failed, cancelled, bytes }
}
```

Fotografer lalu membuka folder itu di File Explorer / Finder seperti biasa.

## Aturan pencocokan

Nama foto pilihan dicocokkan ke file RAW **tanpa ekstensi**, huruf besar / kecil diabaikan (`dsc_0001.JPG` cocok dengan `DSC_0001.NEF`), dan Unicode dinormalisasi (NFC).

1. **Persis dulu** (`matchType: "exact"`).
2. Kalau tidak ada yang persis, akhiran ekspor dibuang satu per satu, maksimal 3 langkah (`matchType: "suffix"`): `-Edit`, `_edited`, `-Enhanced-NR`, `-HDR`, `-Pano`, `-web`, `-2` (salinan virtual Lightroom), ` (1)`. Contoh: `IMG_0012-Edit.jpg` → `IMG_0012.NEF`. Hasil ini ditandai di laporan supaya diperiksa. Ubah lewat `matchSelection(sel, entries, { suffixPatterns: [...] })`, atau `false` untuk persis saja.
3. Pencocokan satu arah: nama JPG pilihan klien yang punya akhiran, RAW-nya yang polos. Kebalikannya (RAW bernama `X-Edit.NEF`, JPG `X.jpg`) tidak dicocokkan.
4. **Ambigu** (`ambiguous: true`): lebih dari satu RAW dengan nama sama, misal dua kamera atau dua folder hari. **Semuanya disalin**, yang kedua dan seterusnya dinamai `IMG_9 (2).CR2`, dan dicantumkan di laporan.
5. Tidak ketemu → masuk `missing` (dan laporan). Tidak ada tebakan di luar aturan di atas.

Ekstensi RAW yang dikenali: `3fr arw cr2 cr3 crw dcr dng erf fff iiq kdc mef mos mrw nef nrw orf pef raf raw rw2 rwl sr2 srf srw x3f` (ubah lewat `rawExtensions`).

**Sidecar `.xmp`** ikut disalin kalau ada di folder yang sama dengan RAW-nya, bernama `IMG.xmp` (Adobe) atau `IMG.NEF.xmp` (darktable). `.xmp` tanpa RAW terpilih tidak ikut. Kalau dua RAW bernama sama sama-sama punya `.xmp` ber-nama sama, `.xmp`-nya juga dapat nomor `(2)` secara terpisah; di kasus ambigu ini cek manual pasangannya.

## Aturan penyalinan

- Folder tujuan datar (tanpa subfolder), isinya **salinan**; file asli tidak diubah.
- File yang sama dipilih beberapa kali hanya disalin sekali.
- Nama sudah dipakai file lain di tujuan → `(2)`, `(3)`; **tidak pernah menimpa**.
- Nama **dan ukuran** sama dengan file yang sudah ada di tujuan sebelum proses ini mulai → dilewati (`skippedExisting`). Jadi menjalankan ulang aman, dan meneruskan proses yang terhenti hanya menyalin sisanya.
- Satu file gagal (disk penuh, file terkunci) tidak menghentikan yang lain: masuk `failed`, file setengah jadi dihapus.
- Salin berurutan, satu file per waktu (aman untuk file RAW 30–100 MB). `signal` dicek di antara file; file yang sedang disalin diselesaikan dulu, lalu `cancelled: true`.
- Nama folder dari `buildFolderName([...])`: karakter terlarang (`\ / : * ? " < > |`, kontrol) diganti spasi, maksimal 100 karakter, titik / spasi di ujung dibuang, nama reserved Windows (`CON`, `NUL`, `COM1`…) diberi `_`, kosong → `Pilihan klien`.

## Catatan

- "Sudah ada, ukuran sama" dianggap file yang sama. Dua file berbeda dengan ukuran persis sama dan nama sama di tujuan yang sudah ada sebelumnya akan terlewat; sangat jarang untuk RAW.
- Mengubah pilihan klien sesudah folder dibuat: jalankan ulang dengan folder yang sama; RAW baru ditambahkan, yang dibatalkan klien **tidak dihapus** otomatis.
- Server tidak memverifikasi bahwa nama di `selection.items` benar-benar ada di Drive; yang dipakai di sini hanya `name`.
- Folder besar (puluhan ribu file) dipindai dengan `onProgress`; pindai hanya dijalankan sekali, hasilnya (`entries`) bisa dipakai ulang untuk beberapa klien.
