// Renderer generik kolase: membaca `template.layout` + foto + `values`, lalu menggambar ke <canvas>.
// Dipakai untuk pratinjau DAN unduhan (hasilnya identik).
//
// Semua koordinat digambar dalam satuan kanvas penuh (mis. 1080 x 1350).
// Ukuran output diatur lewat ctx.scale, jadi `size` teks tidak perlu dihitung ulang.

const GENERIC_FONTS = [
  "serif",
  "sans-serif",
  "monospace",
  "cursive",
  "fantasy",
  "system-ui",
];

// { bind: "judul" } -> values["judul"]. Selain itu, kembalikan nilainya apa adanya.
export function resolve(v, values) {
  if (v && typeof v === "object" && "bind" in v) return values[v.bind];
  return v;
}

// Nilai awal form = `default` tiap field, dikunci dengan `key`.
export function getInitialValues(template) {
  return Object.fromEntries(
    (template.fields || []).map((f) => [f.key, f.default]),
  );
}

export function loadImage(src) {
  return new Promise((resolveImg, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolveImg(img);
    img.onerror = reject;
    img.src = src;
  });
}

// Muat semua gambar dekorasi (elemen type "image") dari el.url, sekali per asset.
// Kunci Map = el.asset. Yang url-nya null atau gagal dimuat dilewati, tidak melempar error.
export async function loadDecorations(template) {
  const urlByAsset = new Map();
  for (const el of template.layout.elements) {
    if (el.type === "image" && el.url && !urlByAsset.has(el.asset)) {
      urlByAsset.set(el.asset, el.url);
    }
    // foto contoh slot (photo.sample) dimuat ke Map yang sama, kuncinya id gambar
    if (
      el.type === "photo" &&
      el.sample &&
      el.sample_url &&
      !urlByAsset.has(el.sample)
    ) {
      urlByAsset.set(el.sample, el.sample_url);
    }
  }
  const entries = await Promise.all(
    [...urlByAsset].map(async ([asset, url]) => [
      asset,
      await loadImage(url).catch(() => null),
    ]),
  );
  return new Map(entries.filter(([, img]) => img));
}

function fontString(el, values) {
  const family = resolve(el.font, values) || "sans-serif";
  const fam = GENERIC_FONTS.includes(family)
    ? family
    : `"${family}", sans-serif`;
  const italic = resolve(el.italic, values) ? "italic " : "";
  const weight = el.weight === "bold" ? "bold" : "normal";
  return `${italic}${weight} ${el.size}px ${fam}`;
}

function textOf(el, values) {
  let t = resolve(el.value, values);
  if (t === null || t === undefined || t === "") return "";
  t = String(t);
  return resolve(el.uppercase, values) ? t.toUpperCase() : t;
}

// Pastikan font sudah termuat sebelum menggambar teks. Panggil sebelum drawCollage.
export async function prepareFonts(template, values) {
  if (typeof document === "undefined" || !document.fonts) return;
  const jobs = [];
  for (const el of template.layout.elements) {
    if (el.type !== "text") continue;
    if (resolve(el.visible, values) === false) continue;
    jobs.push(
      document.fonts
        .load(fontString(el, values), textOf(el, values) || "A")
        .catch(() => {}),
    );
  }
  await Promise.all(jobs);
}

// Path bentuk (rect / rect membulat / elips) pada kotak (x, y, w, h).
function shapePath(ctx, x, y, w, h, shape, radiusPct) {
  ctx.beginPath();
  if (shape === "ellipse") {
    ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
    return;
  }
  const r = Math.min(((radiusPct || 0) / 100) * Math.min(w, h), w / 2, h / 2);
  if (r <= 0) {
    ctx.rect(x, y, w, h);
    return;
  }
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Semua gambar di bawah ini dalam koordinat lokal: kotak elemen mulai dari (0, 0).

function drawPhoto(ctx, el, w, h, img, values) {
  const shape = el.shape || "rect";

  ctx.save();
  shapePath(ctx, 0, 0, w, h, shape, el.radius);
  ctx.clip();

  if (!img) {
    // placeholder kalau belum ada foto
    ctx.fillStyle = "#e5e7eb";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#9ca3af";
    ctx.font = `${Math.max(12, Math.min(w, h) * 0.12)}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`Foto ${el.slot}`, w / 2, h / 2);
  } else if ((el.fit || "cover") === "contain") {
    const s = Math.min(w / img.width, h / img.height);
    const dw = img.width * s;
    const dh = img.height * s;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  } else {
    // cover: potong sumber supaya rasio sama dengan bingkai
    const s = Math.max(w / img.width, h / img.height);
    const sw = w / s;
    const sh = h / s;
    ctx.drawImage(
      img,
      (img.width - sw) / 2,
      (img.height - sh) / 2,
      sw,
      sh,
      0,
      0,
      w,
      h,
    );
  }
  ctx.restore();

  const bw = el.border_width || 0;
  if (bw > 0) {
    ctx.save();
    shapePath(ctx, bw / 2, bw / 2, w - bw, h - bw, shape, el.radius);
    ctx.lineWidth = bw;
    ctx.strokeStyle = resolve(el.border_color, values) || "#ffffff";
    ctx.stroke();
    ctx.restore();
  }
}

function drawText(ctx, el, w, h, values) {
  const text = textOf(el, values);
  if (!text) return;

  ctx.font = fontString(el, values);
  ctx.fillStyle = resolve(el.color, values) || "#000000";
  ctx.textBaseline = "middle";

  const align = el.align || "left";
  ctx.textAlign = align;
  const tx = align === "center" ? w / 2 : align === "right" ? w : 0;

  // bungkus teks di dalam lebar kotak
  const lines = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(" ")) {
      const test = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(test).width > w) {
        lines.push(line);
        line = word;
      } else {
        line = test;
      }
    }
    lines.push(line);
  }

  const lh = el.size * (el.line_height || 1.2);
  const total = lines.length * lh;
  const valign = el.valign || "top";
  const startY =
    valign === "middle" ? (h - total) / 2 : valign === "bottom" ? h - total : 0;

  lines.forEach((line, i) => ctx.fillText(line, tx, startY + (i + 0.5) * lh));
}

function drawBox(ctx, el, w, h, values) {
  ctx.fillStyle = resolve(el.color, values) || "#000000";
  shapePath(ctx, 0, 0, w, h, el.shape || "rect", el.radius);
  ctx.fill();
}

// Gambar dekorasi tetap (daun, pita, dst). Bukan foto user, jadi tidak pakai slot.
function drawDecoration(ctx, el, w, h, img) {
  if (!img) return; // gambar hilang / belum termuat: lewati
  if ((el.fit || "contain") === "cover") {
    const s = Math.max(w / img.width, h / img.height);
    const sw = w / s;
    const sh = h / s;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();
    ctx.drawImage(
      img,
      (img.width - sw) / 2,
      (img.height - sh) / 2,
      sw,
      sh,
      0,
      0,
      w,
      h,
    );
    ctx.restore();
  } else {
    const s = Math.min(w / img.width, h / img.height);
    const dw = img.width * s;
    const dh = img.height * s;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }
}

/**
 * Gambar kolase ke canvas (sinkron).
 * @param canvas   elemen <canvas>
 * @param template { layout, fields }
 * @param images   array HTMLImageElement (foto user). Slot N memakai images[(N-1) % images.length]
 * @param values   { [key]: nilai } dari form
 * @param outWidth lebar piksel canvas output (tinggi mengikuti rasio kanvas)
 * @param decorations Map asset-id -> HTMLImageElement, hasil loadDecorations(template)
 * @param options  { useSamples }: true = slot yang tidak punya foto user diisi foto contoh (photo.sample).
 *                 Untuk pratinjau saja; hasil unduhan user tidak boleh memakainya.
 */
export function drawCollage(
  canvas,
  template,
  images,
  values,
  outWidth,
  decorations = new Map(),
  options = {},
) {
  const { canvas: cv, elements } = template.layout;
  const W = cv.width;
  const H = cv.height;
  const scale = outWidth / W;

  canvas.width = Math.round(outWidth);
  canvas.height = Math.round(H * scale);
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);

  ctx.fillStyle = resolve(cv.background, values) || "#ffffff";
  ctx.fillRect(0, 0, W, H);

  // z kecil digambar duluan; kalau sama, urutan array (sort stabil)
  const ordered = elements
    .map((el, i) => ({ el, i }))
    .sort((a, b) => (a.el.z ?? a.i) - (b.el.z ?? b.i) || a.i - b.i);

  for (const { el } of ordered) {
    if (resolve(el.visible, values) === false) continue;

    const x = (el.x / 100) * W;
    const y = (el.y / 100) * H;
    const w = (el.w / 100) * W;
    const h = (el.h / 100) * H;

    ctx.save();
    ctx.globalAlpha = el.opacity ?? 1;
    // rotasi di sekitar pusat elemen
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(((el.rotation || 0) * Math.PI) / 180);
    ctx.translate(-w / 2, -h / 2);

    if (el.type === "photo") {
      // foto user dulu (diulang bergiliran kalau kurang dari jumlah slot);
      // kalau user belum punya foto sama sekali, pratinjau memakai foto contoh slot
      let img = images.length ? images[(el.slot - 1) % images.length] : null;
      if (!img && options.useSamples && el.sample)
        img = decorations.get(el.sample) ?? null;
      drawPhoto(ctx, el, w, h, img, values);
    } else if (el.type === "text") {
      drawText(ctx, el, w, h, values);
    } else if (el.type === "box") {
      drawBox(ctx, el, w, h, values);
    } else if (el.type === "image") {
      drawDecoration(ctx, el, w, h, decorations.get(el.asset));
    }
    ctx.restore();
  }
}

/** Render kolase ke Blob tanpa mengunduh (dipakai untuk membuat thumbnail). */
export async function renderCollageBlob(
  template,
  images,
  values,
  { width, type = "image/png", quality = 0.92, useSamples = false } = {},
) {
  const [decorations] = await Promise.all([
    loadDecorations(template),
    prepareFonts(template, values),
  ]);
  const canvas = document.createElement("canvas");
  drawCollage(
    canvas,
    template,
    images,
    values,
    width ?? template.layout.canvas.width,
    decorations,
    {
      useSamples,
    },
  );

  const blob = await new Promise((res) => canvas.toBlob(res, type, quality));
  if (!blob) throw new Error("Gagal membuat gambar");
  return blob;
}

/** Render ukuran penuh lalu unduh sebagai PNG / JPEG. */
export async function downloadCollage(
  template,
  images,
  values,
  filename = "kolase",
  type = "image/png",
) {
  const [decorations] = await Promise.all([
    loadDecorations(template),
    prepareFonts(template, values),
  ]);
  const canvas = document.createElement("canvas");
  drawCollage(
    canvas,
    template,
    images,
    values,
    template.layout.canvas.width,
    decorations,
  );

  const blob = await new Promise((res) => canvas.toBlob(res, type, 0.95));
  if (!blob) throw new Error("Gagal membuat gambar");

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}.${type === "image/jpeg" ? "jpg" : "png"}`;
  a.click();
  URL.revokeObjectURL(url);
}
