"use client";

// Taruh sebagai app/.../collage/page.jsx (halaman "Kolase IG" untuk user)
// Jumlah "../" di import mengikuti kedalaman folder (3 tingkat seperti halaman booking); sesuaikan.
//
// Alur: pilih foto (hanya di memori browser) -> daftar template dengan foto itu -> pilih template ->
// atur teks/warna/dst -> unduh. Foto tidak diunggah dan hasil kolase tidak disimpan di server.
// Di halaman edit, tombol "+" di atas tiap slot pada pratinjau MENIMPA foto slot itu saja.

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { RiLockFill } from "react-icons/ri";
import { IoAdd, IoClose } from "react-icons/io5";
import TableSection from "../../../components/table-section.jsx";
import Button from "../../../components/button.jsx";
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import CollageTemplateCard from "../../../components/collage-template-card.jsx";
import CollagePreview from "../../../components/admin/collage-preview.jsx";
import CollageFieldForm from "../../../components/user/collage-field-form.jsx";
import {
  downloadCollage,
  getInitialValues,
  loadImage,
} from "../../../components/admin/collage-render.js";
import { useCollageTemplates } from "../../../features/user/collage/hooks.js";

const LIMIT = 12; // kelipatan 2, 3, dan 4 supaya grid terisi rapi di tiap lebar layar
const MAX_SIDE = 2400; // foto yang lebih besar diperkecil sekali saat dipilih, supaya pratinjau tetap ringan
const MAX_PHOTOS = 30; // sama dengan jumlah slot foto maksimal di template
const UPGRADE_HREF = "/pricing"; // GANTI ke halaman upgrade / pilih plan di proyekmu

const TEXT_OPTIONS = [
  { value: "text", label: "Ada teks" },
  { value: "plain", label: "Tanpa teks" },
];

const controlClass =
  "w-full rounded-xl border border-secondary/50 bg-transparent p-2 text-secondary outline-none focus:border-2 focus:border-secondary disabled:opacity-50";

// Muat foto dari object URL; kalau sisi terpanjang > MAX_SIDE, perkecil ke canvas.
// Hasilnya bisa langsung dipakai drawImage (punya width / height).
async function loadPhotoSource(url) {
  const img = await loadImage(url);
  const longest = Math.max(img.width, img.height);
  if (longest <= MAX_SIDE) return img;

  const scale = MAX_SIDE / longest;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

// Menjaga rasio kanvas template di dalam area persegi pada card (setara object-contain).
function FitBox({ canvas, children }) {
  const portrait = canvas.height >= canvas.width;
  return (
    <div className="flex h-full w-full items-center justify-center">
      <div
        style={{
          aspectRatio: `${canvas.width} / ${canvas.height}`,
          ...(portrait ? { height: "100%" } : { width: "100%" }),
          maxWidth: "100%",
          maxHeight: "100%",
        }}
      >
        {children}
      </div>
    </div>
  );
}

// Pratinjau canvas baru digambar saat card terlihat di layar (daftar bisa sampai 200 template).
function LazyBox({ children }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="h-full w-full">
      {visible ? children : null}
    </div>
  );
}

function UserTemplateCard({ template, images, onUse, onUpgrade }) {
  const values = useMemo(() => getInitialValues(template), [template]);
  const locked = Boolean(template.locked);
  const noPhotos = images.length === 0;

  return (
    <CollageTemplateCard
      template={template}
      media={
        // Belum ada foto user dan ada thumbnail: pakai thumbnail (murah). Selain itu gambar pratinjau
        // langsung dengan foto user (atau foto contoh template kalau belum ada foto).
        noPhotos && template.preview_url ? (
          <img
            src={template.preview_url}
            alt={template.name}
            crossOrigin="anonymous"
            className="h-full w-full object-contain"
          />
        ) : (
          <FitBox canvas={template.layout.canvas}>
            <LazyBox>
              <CollagePreview
                template={template}
                images={images}
                values={values}
                width={480}
              />
            </LazyBox>
          </FitBox>
        )
      }
      overlay={
        locked && (
          <div className="absolute right-2 top-2 rounded-full bg-surface/90 p-2">
            <RiLockFill title="Khusus PRO" className="text-xl text-secondary" />
          </div>
        )
      }
      actions={
        locked ? (
          <Button
            type="button"
            secondary
            label="Buka dengan PRO"
            className="w-full bg-secondary/5"
            onClick={onUpgrade}
          />
        ) : (
          <Button
            type="button"
            label="Pakai Template"
            className="w-full"
            onClick={onUse}
          />
        )
      }
    />
  );
}

// Baris foto: foto yang sudah dipilih di kiri, kotak "+" di ujung kanan. Tiap foto bertambah,
// kotak "+" bergeser ke kanan (baris bisa digulung kalau penuh). Hanya tampil di halaman daftar.
function PhotoPicker({ photos, loading, onPick, onRemove }) {
  const inputRef = useRef(null);
  const scrollerRef = useRef(null);
  const prevCount = useRef(photos.length);
  const full = photos.length >= MAX_PHOTOS;

  // setelah foto bertambah, gulung ke ujung supaya kotak "+" tetap kelihatan
  useEffect(() => {
    if (photos.length > prevCount.current) {
      const node = scrollerRef.current;
      node?.scrollTo({ left: node.scrollWidth, behavior: "smooth" });
    }
    prevCount.current = photos.length;
  }, [photos.length]);

  return (
    <div className="flex flex-col gap-3 rounded-xl bg-primary p-4">
      <div ref={scrollerRef} className="flex gap-2 overflow-x-auto pb-1">
        {photos.map((p, i) => (
          <div key={p.url} className="relative h-20 w-20 shrink-0">
            <img
              src={p.url}
              alt={`Foto ${i + 1}`}
              className="h-full w-full rounded-xl object-cover"
            />
            <button
              type="button"
              aria-label={`Hapus foto ${i + 1}`}
              onClick={() => onRemove(p.url)}
              className="absolute -right-1 -top-1 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-surface text-secondary shadow transition-colors hover:bg-secondary/10"
            >
              <IoClose />
            </button>
          </div>
        ))}

        {!full && (
          <button
            type="button"
            aria-label="Tambah foto"
            title="Tambah foto"
            disabled={loading}
            onClick={() => inputRef.current?.click()}
            className={`flex h-20 w-20 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-surface text-3xl text-secondary transition-colors hover:bg-secondary/10 disabled:cursor-not-allowed disabled:opacity-50 ${
              loading ? "animate-pulse" : ""
            }`}
          >
            <IoAdd />
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          onPick(e.target.files);
          e.target.value = ""; // supaya memilih file yang sama lagi tetap memicu onChange
        }}
      />
      <div>
        <p className="text-sm text-secondary/70">
          Pilih fotomu, lalu lihat semua template dengan foto itu.
        </p>
      </div>
    </div>
  );
}

// Tombol "+" di atas satu slot foto pada pratinjau. Slot yang belum punya foto: tombol besar di
// tengah. Slot yang sudah berisi: tombol kecil di pojok kanan bawah (untuk menimpa fotonya).
function SlotPlus({ empty, busy, label, onClick }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={busy}
      onClick={onClick}
      className={`pointer-events-auto absolute flex cursor-pointer items-center justify-center rounded-full bg-surface/90 text-secondary shadow transition-colors hover:bg-surface disabled:cursor-wait ${
        empty
          ? "left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 text-3xl"
          : "bottom-2 right-2 h-9 w-9 text-2xl"
      } ${busy ? "animate-pulse" : ""}`}
    >
      <IoAdd />
    </button>
  );
}

function CollageEditorView({ template, photos, onLoadPhoto, onBack }) {
  const [values, setValues] = useState(() => getInitialValues(template));
  const [format, setFormat] = useState("image/png");
  const [downloading, setDownloading] = useState(false);
  const [busySlot, setBusySlot] = useState(null);
  const inputRef = useRef(null);
  const pendingSlot = useRef(null);

  // Foto yang MENIMPA satu slot: slot (0-based) -> { url, source }. Hidup hanya selama halaman
  // edit ini terbuka dan tidak masuk ke daftar foto. Ref-nya menyimpan nilai terbaru untuk
  // melepas object URL (saat ditimpa lagi atau saat halaman edit ditutup).
  const [slotOverrides, setSlotOverrides] = useState({});
  const overridesRef = useRef({});
  useEffect(
    () => () =>
      Object.values(overridesRef.current).forEach((o) =>
        URL.revokeObjectURL(o.url),
      ),
    [],
  );

  const photoEls = useMemo(
    () => template.layout.elements.filter((e) => e.type === "photo"),
    [template],
  );
  const photoCount = photoEls.length;

  // Foto per slot: kalau slot itu pernah ditimpa, pakai foto timpaannya. Kalau tidak, foto ke-N
  // dari daftar foto untuk slot N (diulang bergiliran kalau foto kurang). Tanpa daftar foto dan
  // tanpa timpaan: slot kosong (null).
  const slotPhotos = useMemo(
    () =>
      Array.from(
        { length: photoCount },
        (_, i) =>
          slotOverrides[i] ??
          (photos.length ? photos[i % photos.length] : null),
      ),
    [photos, slotOverrides, photoCount],
  );

  // Slot kosong dibiarkan null: pratinjau memakai foto contoh template, atau kotak abu-abu.
  const slotImages = useMemo(
    () => slotPhotos.map((p) => p?.source ?? null),
    [slotPhotos],
  );

  const filledCount = slotPhotos.filter(Boolean).length;
  const allFilled = photoCount > 0 && filledCount === photoCount;

  const setValue = (key, v) => setValues((prev) => ({ ...prev, [key]: v }));

  const openPicker = (slotIndex) => {
    if (busySlot !== null) return;
    pendingSlot.current = slotIndex;
    inputRef.current?.click();
  };

  // Foto yang dipilih langsung MENIMPA slot yang diklik; daftar foto tidak berubah.
  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // supaya memilih file yang sama lagi tetap memicu onChange
    const slotIndex = pendingSlot.current;
    if (!file || slotIndex === null) return;

    setBusySlot(slotIndex);
    try {
      const entry = await onLoadPhoto(file);
      if (!entry) return; // gagal dibaca; pesannya sudah ditampilkan

      const old = overridesRef.current[slotIndex];
      if (old) URL.revokeObjectURL(old.url);
      const next = { ...overridesRef.current, [slotIndex]: entry };
      overridesRef.current = next;
      setSlotOverrides(next);
    } finally {
      setBusySlot(null);
    }
  };

  const handleDownload = async () => {
    if (downloading || !allFilled) return;
    setDownloading(true);
    try {
      await downloadCollage(template, slotImages, values, template.key, format);
    } catch {
      // penyebab paling umum: gambar dekorasi dari domain tanpa CORS membuat canvas "tainted"
      notify.error("Gagal mengunduh kolase. Coba lagi.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="grid gap-6 rounded-xl bg-primary p-4 lg:grid-cols-2">
      <div className="flex flex-col gap-3 self-start lg:sticky lg:top-2">
        <Button
          type="button"
          secondary
          label="← Kembali ke daftar"
          className="bg-secondary/5"
          onClick={onBack}
        />

        <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-secondary/20 bg-surface">
          <CollagePreview
            template={template}
            images={slotImages}
            values={values}
            width={720}
          />

          {/* Lapisan tombol "+": ditempatkan dengan koordinat persen dan rotasi yang sama dengan
              layout, jadi pas di atas tiap slot foto. Tidak ikut ke hasil unduhan. */}
          <div className="pointer-events-none absolute inset-0">
            {photoEls.map((el) => {
              const slotIndex = el.slot - 1;
              const filled = Boolean(slotPhotos[slotIndex]);
              return (
                <div
                  key={el.id}
                  className="absolute"
                  style={{
                    left: `${el.x}%`,
                    top: `${el.y}%`,
                    width: `${el.w}%`,
                    height: `${el.h}%`,
                    transform: el.rotation
                      ? `rotate(${el.rotation}deg)`
                      : undefined,
                  }}
                >
                  <SlotPlus
                    empty={!filled}
                    busy={busySlot === slotIndex}
                    label={filled ? "Ganti foto di posisi ini" : "Tambah foto"}
                    onClick={() => openPicker(slotIndex)}
                  />
                </div>
              );
            })}
          </div>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          hidden
          onChange={handleFile}
        />
      </div>

      <div className="flex flex-col gap-4">
        <div>
          <p className="text-2xl font-semibold text-secondary">
            {template.name}
          </p>
          {template.description && (
            <p className="text-secondary/70">{template.description}</p>
          )}
        </div>

        {!allFilled ? (
          <p className="rounded-xl bg-accent/10 p-4 text-secondary">
            Klik tanda + di pratinjau untuk mengisi foto di tiap posisi (
            {filledCount}/{photoCount} terisi).
          </p>
        ) : (
          <p className="text-sm text-secondary/60">
            Klik tanda + di pratinjau untuk mengganti foto di posisi itu.
          </p>
        )}

        <CollageFieldForm
          fields={template.fields}
          values={values}
          onChange={setValue}
        />

        <div className="flex flex-wrap items-end gap-3">
          <label className="flex min-w-[180px] flex-1 flex-col gap-1 text-secondary">
            Format
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className={controlClass}
            >
              <option value="image/png">PNG (kualitas terbaik)</option>
              <option value="image/jpeg">
                JPEG (lebih kecil, cocok untuk IG)
              </option>
            </select>
          </label>
          <Button
            type="button"
            label={downloading ? "Menyiapkan..." : "Unduh"}
            disabled={downloading || !allFilled}
            onClick={handleDownload}
          />
        </div>
      </div>
    </div>
  );
}

export default function CollagePage() {
  const router = useRouter();
  const { data, isLoading, isFetching, error, refetch } = useCollageTemplates();

  const [filters, setFilters] = useState({
    photos: "",
    text: "",
    search: "",
    page: 1,
  });
  const [selectedId, setSelectedId] = useState(null);

  // foto user: [{ url, source }], hanya di memori browser
  const [photos, setPhotos] = useState([]);
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const photosRef = useRef([]);

  // Ganti filter apa pun -> kembali ke halaman 1
  const setFilter = (name) => (value) =>
    setFilters((prev) => ({ ...prev, [name]: value, page: 1 }));
  const setPage = (page) => setFilters((prev) => ({ ...prev, page }));

  useEffect(() => {
    if (!error) return;
    const apiError = normalizeApiError(error);
    notify.error(apiError.message);
  }, [error]);

  // lepas object URL saat halaman ditutup
  useEffect(
    () => () => photosRef.current.forEach((p) => URL.revokeObjectURL(p.url)),
    [],
  );

  // Foto baru DITAMBAHKAN ke yang sudah ada (bukan mengganti). Dipakai baris foto di halaman daftar.
  const handlePick = async (fileList) => {
    const picked = Array.from(fileList || []);
    if (picked.length === 0) return;

    const room = MAX_PHOTOS - photosRef.current.length;
    if (room <= 0) {
      notify.error(`Maksimal ${MAX_PHOTOS} foto`);
      return;
    }
    const files = picked.slice(0, room);
    if (files.length < picked.length) {
      notify.error(`Maksimal ${MAX_PHOTOS} foto, sebagian tidak ditambahkan`);
    }

    setLoadingPhotos(true);
    try {
      const loaded = await Promise.all(
        files.map(async (file) => {
          const url = URL.createObjectURL(file);
          try {
            return { url, source: await loadPhotoSource(url) };
          } catch {
            URL.revokeObjectURL(url);
            return null;
          }
        }),
      );
      const ok = loaded.filter(Boolean);
      if (ok.length < files.length) {
        notify.error(
          `${files.length - ok.length} foto tidak bisa dibaca (coba JPEG atau PNG)`,
        );
      }
      if (ok.length === 0) return;

      const next = [...photosRef.current, ...ok];
      photosRef.current = next;
      setPhotos(next);
    } finally {
      setLoadingPhotos(false);
    }
  };

  // Foto untuk MENIMPA satu slot di halaman edit: hanya dimuat, TIDAK masuk ke daftar foto.
  // Pemanggil yang melepas object URL-nya.
  const handleLoadSlotPhoto = async (file) => {
    const url = URL.createObjectURL(file);
    try {
      return { url, source: await loadPhotoSource(url) };
    } catch {
      URL.revokeObjectURL(url);
      notify.error("Foto tidak bisa dibaca (coba JPEG atau PNG)");
      return null;
    }
  };

  const handleRemove = (url) => {
    const target = photosRef.current.find((p) => p.url === url);
    if (target) URL.revokeObjectURL(target.url);
    const next = photosRef.current.filter((p) => p.url !== url);
    photosRef.current = next;
    setPhotos(next);
  };

  const images = useMemo(() => photos.map((p) => p.source), [photos]);

  const all = useMemo(() => data?.data ?? [], [data]);

  const photoOptions = useMemo(
    () =>
      [...new Set(all.map((t) => t.photo_count))]
        .sort((a, b) => a - b)
        .map((n) => ({ value: String(n), label: `${n} foto` })),
    [all],
  );

  // Daftar membawa maksimal 200 template tanpa paging server, jadi filter dan paging di sini.
  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return all.filter((t) => {
      if (filters.photos && String(t.photo_count) !== filters.photos)
        return false;
      if (filters.text === "text" && !t.has_text) return false;
      if (filters.text === "plain" && t.has_text) return false;
      if (q && !t.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [all, filters.photos, filters.text, filters.search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / LIMIT));
  const page = Math.min(filters.page, totalPages);
  const rows = filtered.slice((page - 1) * LIMIT, page * LIMIT);

  // `locked` hanya petunjuk untuk UI (server tidak bisa memaksanya karena kolase dirender di browser)
  const selected = selectedId ? all.find((t) => t.id === selectedId) : null;
  const editing = Boolean(selected && !selected.locked);
  const goUpgrade = () => router.push(UPGRADE_HREF);

  const handleUse = (template) => {
    setSelectedId(template.id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="flex min-h-full w-full flex-col gap-2 bg-surface">
      {/* Di halaman edit, foto diisi lewat tombol "+" di pratinjau, jadi baris foto disembunyikan */}
      {!editing && (
        <PhotoPicker
          photos={photos}
          loading={loadingPhotos}
          onPick={handlePick}
          onRemove={handleRemove}
        />
      )}

      {editing ? (
        <CollageEditorView
          key={selected.id}
          template={selected}
          photos={photos}
          onLoadPhoto={handleLoadSlotPhoto}
          onBack={() => setSelectedId(null)}
        />
      ) : (
        <TableSection
          filters={[
            {
              type: "select",
              name: "photos",
              value: filters.photos,
              onChange: setFilter("photos"),
              placeholder: "Semua Jumlah Foto",
              options: photoOptions,
            },
            {
              type: "select",
              name: "text",
              value: filters.text,
              onChange: setFilter("text"),
              placeholder: "Dengan / Tanpa Teks",
              options: TEXT_OPTIONS,
            },
          ]}
          search={{
            value: filters.search,
            onChange: setFilter("search"),
            placeholder: "cari nama template ....",
          }}
          page={page}
          totalPages={totalPages}
          onPageChange={setPage}
        >
          {isLoading ? (
            <div
              className="grid grid-cols-1 gap-4 rounded-xl bg-primary p-4 sm:grid-cols-2 lg:grid-cols-4"
              aria-busy="true"
            >
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-80 animate-pulse rounded-xl bg-secondary/10"
                />
              ))}
            </div>
          ) : !data ? (
            <div className="flex flex-col items-center gap-4 py-10">
              <p className="text-secondary/70">Template tidak bisa dimuat.</p>
              <div className="w-full max-w-xs">
                <Button
                  type="button"
                  label="Coba Lagi"
                  disabled={isFetching}
                  onClick={() => refetch()}
                />
              </div>
            </div>
          ) : rows.length === 0 ? (
            <p className="py-10 text-center text-secondary/70">
              Tidak ada template yang cocok.
            </p>
          ) : (
            <ul className="grid grid-cols-1 gap-4 rounded-xl bg-primary p-2 sm:grid-cols-2 lg:grid-cols-4">
              {rows.map((template) => (
                <UserTemplateCard
                  key={template.id}
                  template={template}
                  images={images}
                  onUse={() => handleUse(template)}
                  onUpgrade={goUpgrade}
                />
              ))}
            </ul>
          )}
        </TableSection>
      )}
    </div>
  );
}
