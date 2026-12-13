// Memuat skrip Midtrans Snap sekali saja. url (snap_js_url) dan clientKey datang
// dari GET /subscription/plans, jadi tidak ada yang di-hardcode (sandbox vs production
// ditentukan server).

const pending = new Map();

export function loadSnap({ url, clientKey }) {
  if (typeof window === "undefined") {
    return Promise.reject(
      new Error("Halaman pembayaran hanya bisa dibuka di browser."),
    );
  }

  if (window.snap) return Promise.resolve(window.snap);
  if (pending.has(url)) return pending.get(url);

  const promise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = url;
    script.async = true;
    script.setAttribute("data-client-key", clientKey);

    script.onload = () =>
      window.snap
        ? resolve(window.snap)
        : reject(new Error("Halaman pembayaran gagal dimuat."));

    script.onerror = () => {
      pending.delete(url); // boleh dicoba lagi
      script.remove();
      reject(
        new Error(
          "Tidak bisa memuat halaman pembayaran. Periksa koneksi internet Anda.",
        ),
      );
    };

    document.head.appendChild(script);
  });

  pending.set(url, promise);
  return promise;
}
