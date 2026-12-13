import { createElement } from "react";

// Library PDF dimuat hanya saat tombol Unduh PDF diklik, jadi tidak membebani
// halaman booking.
async function build(props) {
  const [{ pdf }, { default: SheetDocument }] = await Promise.all([
    import("@react-pdf/renderer"),
    import("./pdf-sheet.jsx"),
  ]);

  return pdf(createElement(SheetDocument, props)).toBlob();
}

const safeName = (name) =>
  String(name || "dokumen")
    .replace(/[^\w.-]+/g, "-")
    .replace(/^-+|-+$/g, "");

// Membuat PDF dari props lembar (lihat pdf-sheet.jsx) lalu mengunduhnya
// dengan nama "<filename>.pdf".
export default async function downloadSheetPdf(props, filename) {
  let blob;

  try {
    blob = await build(props);
  } catch (err) {
    // Logo dari alamat lain kadang gagal dimuat (CORS). Coba lagi tanpa logo.
    if (!props.business?.logo_url) throw err;

    blob = await build({
      ...props,
      business: { ...props.business, logo_url: null },
    });
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${safeName(filename)}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
