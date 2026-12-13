// Cetak satu elemen sebagai dokumen sendiri (untuk "Simpan sebagai PDF").
// Elemen disalin ke iframe tersembunyi bersama semua stylesheet halaman,
// jadi tampilannya sama dengan di layar, tanpa sidebar, topbar, atau overlay.
// Class tema (mis. dark) sengaja tidak disalin, supaya hasil cetak selalu terang.
//
// Opsi:
//   sheet: true  -> elemen adalah lembar A4 utuh (desain sendiri). Margin kertas
//                   0 dan tidak dibungkus, supaya pita warna sampai ke tepi.
//   margin       -> margin kertas, default "14mm" (atau "0" kalau sheet)

const escapeHtml = (text) =>
  String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;");

export default function printElement(
  el,
  title = "Dokumen",
  { sheet = false, margin } = {},
) {
  if (!el) return;

  const pageMargin = margin ?? (sheet ? "0" : "14mm");

  const styles = [...document.querySelectorAll('link[rel="stylesheet"], style')]
    .map((node) => node.outerHTML)
    .join("\n");

  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  Object.assign(iframe.style, {
    position: "fixed",
    right: "0",
    bottom: "0",
    width: "0",
    height: "0",
    border: "0",
  });
  document.body.appendChild(iframe);

  const body = sheet
    ? el.outerHTML
    : `<div style="max-width: 800px; margin: 0 auto;">${el.outerHTML}</div>`;

  const doc = iframe.contentDocument;
  doc.open();
  doc.write(`<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<title>${escapeHtml(title)}</title>
${styles}
<style>
  @page { size: A4; margin: ${pageMargin}; }
  :root { color-scheme: light; }
  html, body { margin: 0; background: #fff !important; }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
</style>
</head>
<body>${body}</body>
</html>`);
  doc.close();

  const cleanup = () => setTimeout(() => iframe.remove(), 500);
  const run = () => {
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
  };

  // Tunggu stylesheet selesai dimuat, baru cetak
  const links = [...doc.querySelectorAll('link[rel="stylesheet"]')];
  Promise.all(
    links.map(
      (link) =>
        new Promise((resolve) => {
          if (link.sheet) return resolve();
          link.onload = resolve;
          link.onerror = resolve;
        }),
    ),
  ).then(() => setTimeout(run, 150));

  iframe.contentWindow.onafterprint = cleanup;
}
