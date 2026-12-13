import {
  Document,
  Page,
  View,
  Text,
  Image,
  Svg,
  Defs,
  LinearGradient,
  Stop,
  Rect,
  G,
  StyleSheet,
} from "@react-pdf/renderer";
import { formatRupiah } from "../../lib/format.js";

/*
  Pilih palet: PALETTES.ungu atau PALETTES.brand.
  - ungu  : ungu tua + ungu terang (mirip invoice jsPDF).
  - brand : cokelat tua + oranye brand. Oranye hanya dipakai sebagai latar
            dan strip, tidak pernah sebagai teks di atas kertas putih,
            jadi tetap terbaca.
*/
const PALETTES = {
  ungu: {
    dark: "#7b0a67",
    accent: "#de23e8",
    label: "#de23e8", // warna teks label kecil di kertas putih
    tint: "#faf1fb",
    zebra: "#faf6fb",
    onDark: "#f8defa", // teks sekunder di atas latar gelap
    line: "#e8e1e7",
  },
  brand: {
    dark: "#7c2d12",
    accent: "#ff8a00",
    label: "#7c2d12",
    tint: "#fff4e5",
    zebra: "#fffaf3",
    onDark: "#fed7aa",
    line: "#eadfd5",
  },
};

const P = PALETTES.brand;

// Tetap diekspor, siapa tahu dipakai file lain
export const PDF_ACCENT = P.accent;

const INK = "#171717";
const MUTED = "#666666";
const FAINT = "#999999";
const GREEN = "#15803d";

const PAGE_W = 595.28; // lebar A4 dalam pt
const MARGIN = 40;

const STATUS_TONES = {
  success: { color: GREEN },
  warning: { color: "#b45309" },
  danger: { color: "#b91c1c" },
};

// Tebak warna dari teks status kalau pemanggil tidak mengirim tone
const toneFromLabel = (label) => {
  const t = String(label ?? "").toLowerCase();
  if (t.includes("belum")) return "danger";
  if (t.includes("sebagian") || t.includes("cicil") || t.includes("dp"))
    return "warning";
  if (t.includes("lunas")) return "success";
  return "warning";
};

// Buang string kosong / spasi doang supaya tidak jadi baris kosong
const clean = (list) =>
  list.map((v) => (typeof v === "string" ? v.trim() : v)).filter(Boolean);

// Baris "Sisa tagihan" di daftar total
const isRemainingRow = (row) =>
  String(row?.label ?? "")
    .trim()
    .toLowerCase() === "sisa tagihan";

// Strip gradien: gelap di kiri, terang di kanan
function Gradient({ id, height }) {
  return (
    <Svg width={PAGE_W} height={height}>
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor={P.dark} />
          <Stop offset="1" stopColor={P.accent} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width={PAGE_W} height={height} fill={`url(#${id})`} />
    </Svg>
  );
}

/* ---------- Siluet kota di bawah halaman (digambar pakai rumus) ---------- */

// Angka acak 0..1 yang selalu sama untuk input yang sama (hash sin klasik)
const rnd = (n) => {
  const v = Math.sin(n * 12.9898) * 43758.5453;
  return v - Math.floor(v);
};

// Satu lapis gedung dari kiri ke kanan. Tinggi & lebar dihitung dari rnd().
const buildLayer = ({ seed, minH, maxH, minW, maxW }) => {
  const out = [];
  let x = 0;
  for (let i = 0; x < PAGE_W; i++) {
    const w = minW + (maxW - minW) * rnd(i + seed);
    const h = minH + (maxH - minH) * rnd(i * 3.1 + seed * 7);
    out.push({ x, w, h, i });
    x += w;
  }
  return out;
};

function Skyline({ height = 90 }) {
  const far = buildLayer({ seed: 1.7, minH: 28, maxH: 78, minW: 16, maxW: 34 });
  const near = buildLayer({
    seed: 4.2,
    minH: 16,
    maxH: 56,
    minW: 22,
    maxW: 42,
  });

  return (
    <Svg width={PAGE_W} height={height}>
      {/* lapis belakang: pucat, tanpa jendela, sebagian pakai antena */}
      {far.map((b) => (
        <G key={`f${b.i}`}>
          <Rect
            x={b.x}
            y={height - b.h}
            width={b.w + 0.5}
            height={b.h}
            fill={P.dark}
            fillOpacity={0.09}
          />
          {b.i % 4 === 0 ? (
            <Rect
              x={b.x + b.w / 2 - 0.6}
              y={height - b.h - 12}
              width={1.2}
              height={12}
              fill={P.dark}
              fillOpacity={0.09}
            />
          ) : null}
        </G>
      ))}

      {/* lapis depan: lebih gelap, ada jendela dan atap bertingkat */}
      {near.map((b) => {
        const cols = Math.max(1, Math.floor((b.w - 6) / 7));
        const rows = Math.max(1, Math.floor((b.h - 8) / 9));
        const windows = [];
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if (rnd(b.i * 31 + r * 7 + c * 3) < 0.35) continue; // jendela mati
            windows.push(
              <Rect
                key={`w${b.i}-${r}-${c}`}
                x={b.x + 4 + c * 7}
                y={height - b.h + 6 + r * 9}
                width={3.2}
                height={4.5}
                fill="#ffffff"
                fillOpacity={0.55}
              />,
            );
          }
        }
        return (
          <G key={`n${b.i}`}>
            <Rect
              x={b.x}
              y={height - b.h}
              width={b.w + 0.5}
              height={b.h}
              fill={P.dark}
              fillOpacity={0.16}
            />
            {b.i % 3 === 1 ? (
              <Rect
                x={b.x + b.w * 0.25}
                y={height - b.h - 7}
                width={b.w * 0.5}
                height={7}
                fill={P.dark}
                fillOpacity={0.16}
              />
            ) : null}
            {windows}
          </G>
        );
      })}

      {/* garis tanah */}
      <Rect
        x={0}
        y={height - 1.5}
        width={PAGE_W}
        height={1.5}
        fill={P.dark}
        fillOpacity={0.25}
      />
    </Svg>
  );
}

const s = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 9.5,
    color: INK,
    backgroundColor: "#ffffff",
    paddingTop: 24,
    paddingBottom: 56, // ruang footer
  },

  /* ---------- Header band ---------- */
  band: {
    marginTop: -24, // tarik ke tepi atas kertas
    backgroundColor: P.dark,
    paddingHorizontal: MARGIN,
    paddingTop: 28,
    paddingBottom: 24,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  bandLeft: { flexDirection: "row", flex: 1, marginRight: 20 },
  logoBox: {
    width: 46,
    height: 46,
    marginRight: 12,
    borderRadius: 7,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
  logoImg: { width: 38, height: 38, objectFit: "contain" },
  logoLetter: { fontFamily: "Helvetica-Bold", fontSize: 20, color: P.dark },
  storeCol: { flex: 1 },
  storeName: {
    fontFamily: "Helvetica-Bold",
    fontSize: 13,
    letterSpacing: 0.5,
    color: "#ffffff",
  },
  storeLine: { fontSize: 8, color: P.onDark, lineHeight: 1.4, marginTop: 2 },

  bandRight: { alignItems: "flex-end", flexShrink: 0 },
  kind: {
    fontFamily: "Helvetica-Bold",
    letterSpacing: 2,
    color: "#ffffff",
  },
  badge: {
    marginTop: 8,
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: "#ffffff",
  },
  badgeText: {
    fontFamily: "Helvetica-Bold",
    fontSize: 9.5,
    letterSpacing: 1,
  },
  number: { fontSize: 9, color: P.onDark, marginTop: 8 },
  issued: { fontSize: 8.5, color: P.onDark, marginTop: 2 },

  /* ---------- Isi ---------- */
  body: { paddingHorizontal: MARGIN, paddingTop: 18 },

  // Penerima (kiri) | detail (kanan)
  infoRow: { flexDirection: "row" },
  partyCol: { flex: 1 },
  partyGap: { marginRight: 24 },
  accentLine: { width: 28, height: 2.5, backgroundColor: P.accent },
  sectionLabel: {
    marginTop: 5,
    fontFamily: "Helvetica-Bold",
    fontSize: 7.5,
    letterSpacing: 1.2,
    color: P.label,
  },
  partyName: {
    marginTop: 6,
    fontFamily: "Helvetica-Bold",
    fontSize: 12,
    color: INK,
  },
  partyLine: { marginTop: 2, fontSize: 8.5, color: MUTED },

  panel: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: P.tint,
  },
  panelBar: { width: 4, backgroundColor: P.dark },
  panelBody: { flex: 1, paddingVertical: 9, paddingHorizontal: 12 },
  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 3.5,
    borderBottomWidth: 0.5,
    borderBottomColor: P.line,
  },
  detailLabel: { color: MUTED, fontSize: 8.5 },
  detailValue: {
    flex: 1,
    marginLeft: 10,
    textAlign: "right",
    fontFamily: "Helvetica-Bold",
    fontSize: 8.5,
  },

  /* ---------- Tabel ---------- */
  tableHead: {
    marginTop: 18,
    paddingVertical: 8,
    paddingHorizontal: 14,
    backgroundColor: P.dark,
    flexDirection: "row",
  },
  tableHeadBar: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 4,
    backgroundColor: P.accent,
  },
  th: {
    fontFamily: "Helvetica-Bold",
    fontSize: 8,
    letterSpacing: 0.8,
    color: "#ffffff",
  },
  colNo: { width: 26 },
  colName: { flex: 1 },
  colPrice: { width: 85, textAlign: "right" },
  colQty: { width: 36, textAlign: "center" },
  colTotal: { width: 85, textAlign: "right" },
  tr: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: P.line,
  },
  zebra: { backgroundColor: P.zebra },
  itemName: { fontFamily: "Helvetica-Bold", color: INK },
  itemNote: { fontSize: 8, color: MUTED, marginTop: 2 },
  muted: { color: MUTED },
  tableEnd: { height: 1.5, backgroundColor: P.dark },

  /* ---------- Ringkasan ---------- */
  summary: { marginTop: 16, flexDirection: "row" },
  notesCol: { flex: 1, marginRight: 24 },
  notesText: { marginTop: 6, fontSize: 8, lineHeight: 1.5, color: MUTED },
  totalsCol: { width: 250 },

  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4.5,
    borderBottomWidth: 0.5,
    borderBottomColor: P.line,
  },
  totalLabel: { flex: 1, paddingRight: 10, color: MUTED, fontSize: 8.5 },
  totalValue: {
    fontFamily: "Helvetica-Bold",
    textAlign: "right",
    fontSize: 8.5,
    color: INK,
  },
  paid: { color: GREEN },
  strongText: {
    fontFamily: "Helvetica-Bold",
    fontSize: 10,
    color: INK,
  },

  highlight: {
    marginTop: 8,
    paddingVertical: 11,
    paddingLeft: 18,
    paddingRight: 12,
    backgroundColor: P.dark,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  highlightBar: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 6,
    backgroundColor: P.accent,
  },
  highlightLabel: {
    fontFamily: "Helvetica-Bold",
    fontSize: 9.5,
    color: "#ffffff",
  },
  highlightValue: {
    fontFamily: "Helvetica-Bold",
    fontSize: 12,
    color: "#ffffff",
  },

  remaining: {
    marginTop: 4,
    paddingVertical: 9,
    paddingLeft: 18,
    paddingRight: 12,
    backgroundColor: P.tint,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  remainingBar: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 6,
    backgroundColor: P.dark,
  },
  remainingLabel: {
    fontFamily: "Helvetica-Bold",
    fontSize: 9.5,
    color: P.dark,
  },
  remainingValue: {
    fontFamily: "Helvetica-Bold",
    fontSize: 12,
    color: P.dark,
  },

  thanks: {
    marginTop: 12,
    textAlign: "right",
    fontFamily: "Helvetica-Bold",
    fontSize: 11,
    color: P.label,
  },

  /* ---------- Siluet kota ---------- */
  skyline: { position: "absolute", left: 0, right: 0, bottom: 36 },

  /* ---------- Footer tetap di bawah tiap halaman ---------- */
  footer: { position: "absolute", left: 0, right: 0, bottom: 0 },
  footerRow: {
    marginHorizontal: MARGIN,
    marginBottom: 8,
    paddingTop: 7,
    borderTopWidth: 0.5,
    borderTopColor: "#d9d9d9",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  footerText: { fontSize: 7.5, color: FAINT, maxWidth: 380 },
});

/*
  Dokumen PDF untuk invoice dan kuitansi. Dibuat langsung dengan
  @react-pdf/renderer (teks vektor, warna pasti), bukan hasil cetak halaman.

  status     : { label, tone: "success" | "warning" | "danger" } (opsional,
               kalau kosong diambil dari baris "Status" di infoRows)
  business   : { name, logo_url, whatsapp, instagram, address }
  client     : { name, university_or_agency, whatsapp }
  items      : [{ name, price, note, qty? }]   qty default 1
  infoTitle  : judul panel detail kanan atas (default "DETAIL")
  infoRows   : [[label, nilai]]  isi panel detail kanan atas
  totals     : [{ label, value, tone?: "paid", strong?: true }]
  highlight  : { label, value }  bar gelap di bawah totals
  remaining  : { label, value }  bar sisa tagihan di bawah highlight (opsional,
               kalau kosong diambil dari baris "Sisa tagihan" di totals)
  thanks     : kalimat di bawah total (opsional)
  notes      : teks catatan / syarat di kiri ringkasan (opsional)
  footer     : teks kecil di footer (opsional)
*/
export default function SheetDocument({
  kind,
  number,
  issuedText,
  status,
  partyLabel,
  business,
  client,
  subtitle,
  items = [],
  infoTitle,
  infoRows = [],
  totals = [],
  highlight,
  remaining,
  thanks = "Terima kasih atas kepercayaan Anda",
  notes,
  footer,
}) {
  // Kalau prop `status` tidak dikirim, ambil dari baris "Status" di infoRows
  const statusIdx = infoRows.findIndex(
    ([label]) => String(label).trim().toLowerCase() === "status",
  );
  const statusText =
    statusIdx >= 0 ? String(infoRows[statusIdx][1]).trim() : null;

  const resolvedStatus =
    status ??
    (statusText
      ? { label: statusText, tone: toneFromLabel(statusText) }
      : null);

  // Baris Status dibuang dari panel, karena sudah tampil di header
  const rows =
    statusIdx >= 0 ? infoRows.filter((_, i) => i !== statusIdx) : infoRows;

  const tone = STATUS_TONES[resolvedStatus?.tone] ?? STATUS_TONES.warning;
  const hasDetail = rows.length > 0;

  // "Sisa tagihan" ditarik dari daftar total, lalu tampil di bawah bar total
  const remainingRow = remaining ?? totals.find(isRemainingRow) ?? null;
  const totalRows = totals.filter((row) => !isRemainingRow(row));
  const remainingIsZero =
    remainingRow != null &&
    String(remainingRow.value).replace(/\D/g, "") === "0";

  const storeLines = clean([
    business?.address,
    business?.whatsapp && `WhatsApp: ${business.whatsapp}`,
    business?.instagram && `Instagram: ${business.instagram}`,
  ]);

  const clientLines = clean([
    client?.university_or_agency,
    client?.whatsapp,
    subtitle,
  ]);

  const kindText = String(kind ?? "").toUpperCase();
  const kindSize = kindText.length > 8 ? 18 : 26;
  const storeName = String(business?.name ?? "").trim();

  const footerText =
    footer ??
    clean([
      storeName,
      business?.whatsapp && `WA ${business.whatsapp}`,
      business?.instagram && `IG ${business.instagram}`,
    ]).join("   ·   ");

  return (
    <Document title={`${kind} ${number ?? ""}`.trim()}>
      <Page size="A4" style={s.page}>
        {/* Siluet kota: di belakang konten, tiap halaman */}
        <View style={s.skyline} fixed>
          <Skyline height={90} />
        </View>

        {/* Header band: bisnis (kiri), judul + status (kanan) */}
        <View style={s.band}>
          <View style={s.bandLeft}>
            <View style={s.logoBox}>
              {business?.logo_url ? (
                <Image src={business.logo_url} style={s.logoImg} />
              ) : (
                <Text style={s.logoLetter}>
                  {(storeName.charAt(0) || "S").toUpperCase()}
                </Text>
              )}
            </View>

            <View style={s.storeCol}>
              <Text style={s.storeName}>{storeName.toUpperCase()}</Text>
              {storeLines.map((line) => (
                <Text key={line} style={s.storeLine}>
                  {line}
                </Text>
              ))}
            </View>
          </View>

          <View style={s.bandRight}>
            <Text style={[s.kind, { fontSize: kindSize }]}>{kindText}</Text>
            {resolvedStatus?.label ? (
              <View style={s.badge}>
                <Text style={[s.badgeText, { color: tone.color }]}>
                  {String(resolvedStatus.label).toUpperCase()}
                </Text>
              </View>
            ) : null}
            {number ? <Text style={s.number}>#{number}</Text> : null}
            {issuedText ? <Text style={s.issued}>{issuedText}</Text> : null}
          </View>
        </View>
        <Gradient id="stripTop" height={5} />

        <View style={s.body}>
          {/* Penerima | Detail */}
          <View style={s.infoRow}>
            <View style={[s.partyCol, hasDetail ? s.partyGap : null]}>
              <View style={s.accentLine} />
              <Text style={s.sectionLabel}>
                {String(partyLabel ?? "").toUpperCase()}
              </Text>
              <Text style={s.partyName}>{client?.name}</Text>
              {clientLines.map((line) => (
                <Text key={line} style={s.partyLine}>
                  {line}
                </Text>
              ))}
            </View>

            {hasDetail ? (
              <View style={s.panel}>
                <View style={s.panelBar} />
                <View style={s.panelBody}>
                  <Text style={[s.sectionLabel, { marginTop: 0 }]}>
                    {String(infoTitle || "DETAIL").toUpperCase()}
                  </Text>
                  {rows.map(([label, value], i) => (
                    <View
                      key={`${label}-${i}`}
                      style={[
                        s.detailRow,
                        i === rows.length - 1 ? { borderBottomWidth: 0 } : null,
                        i === 0 ? { marginTop: 4 } : null,
                      ]}
                    >
                      <Text style={s.detailLabel}>{label}</Text>
                      <Text style={s.detailValue}>{value}</Text>
                    </View>
                  ))}
                </View>
              </View>
            ) : null}
          </View>

          {/* Tabel item */}
          <View style={s.tableHead}>
            <View style={s.tableHeadBar} />
            <Text style={[s.th, s.colNo]}>NO</Text>
            <Text style={[s.th, s.colName]}>DESKRIPSI</Text>
            <Text style={[s.th, s.colPrice]}>HARGA</Text>
            <Text style={[s.th, s.colQty]}>JML</Text>
            <Text style={[s.th, s.colTotal]}>TOTAL</Text>
          </View>

          {items.map((item, i) => {
            const qty = item.qty ?? 1;
            const price = item.price ?? 0;

            return (
              <View
                key={item.id ?? i}
                style={[s.tr, i % 2 === 1 ? s.zebra : null]}
                wrap={false}
              >
                <Text style={[s.colNo, s.muted]}>{i + 1}</Text>
                <View style={s.colName}>
                  <Text style={s.itemName}>{item.name}</Text>
                  {item.note ? (
                    <Text style={s.itemNote}>{item.note}</Text>
                  ) : null}
                </View>
                <Text style={s.colPrice}>{formatRupiah(price)}</Text>
                <Text style={s.colQty}>{qty}</Text>
                <Text style={[s.colTotal, { fontFamily: "Helvetica-Bold" }]}>
                  {formatRupiah(price * qty)}
                </Text>
              </View>
            );
          })}
          <View style={s.tableEnd} />

          {/* Ringkasan: catatan + doodle (kiri) | total (kanan) */}
          <View style={s.summary} wrap={false}>
            <View style={s.notesCol}>
              {notes ? (
                <>
                  <View style={s.accentLine} />
                  <Text style={s.sectionLabel}>CATATAN</Text>
                  <Text style={s.notesText}>{notes}</Text>
                </>
              ) : null}
            </View>

            <View style={s.totalsCol}>
              {totalRows.map((row, i) => (
                <View key={`${row.label}-${i}`} style={s.totalRow}>
                  <Text
                    style={[s.totalLabel, row.strong ? s.strongText : null]}
                  >
                    {row.label}
                  </Text>
                  <Text
                    style={[
                      s.totalValue,
                      row.tone === "paid" ? s.paid : null,
                      row.strong ? s.strongText : null,
                    ]}
                  >
                    {row.tone === "paid" ? "- " : ""}
                    {row.value}
                  </Text>
                </View>
              ))}

              {highlight && (
                <View style={s.highlight}>
                  <View style={s.highlightBar} />
                  <Text style={s.highlightLabel}>{highlight.label}</Text>
                  <Text style={s.highlightValue}>{highlight.value}</Text>
                </View>
              )}

              {remainingRow ? (
                <View style={s.remaining}>
                  <View style={s.remainingBar} />
                  <Text style={s.remainingLabel}>{remainingRow.label}</Text>
                  <Text
                    style={[
                      s.remainingValue,
                      remainingIsZero ? { color: GREEN } : null,
                    ]}
                  >
                    {remainingRow.value}
                  </Text>
                </View>
              ) : null}

              {thanks ? <Text style={s.thanks}>{thanks}</Text> : null}
            </View>
          </View>
        </View>

        {/* Footer + nomor halaman + strip bawah */}
        <View style={s.footer} fixed>
          <View style={s.footerRow}>
            <Text style={s.footerText}>{footerText}</Text>
            <Text
              style={s.footerText}
              render={({ pageNumber, totalPages }) =>
                `Halaman ${pageNumber} dari ${totalPages}`
              }
              fixed
            />
          </View>
          <Gradient id="stripBottom" height={6} />
        </View>
      </Page>
    </Document>
  );
}
