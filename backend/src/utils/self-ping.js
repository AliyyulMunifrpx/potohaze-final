// Menjaga service Render Free tidak tidur: server memanggil URL PUBLIK-nya sendiri (GET /health) tiap 10 menit.
// Render menidurkan service Free setelah 15 menit tanpa trafik masuk, jadi 10 menit cukup. Harus lewat URL publik,
// bukan localhost, supaya request-nya benar-benar lewat Render dan dihitung sebagai trafik masuk.
//
// Pakai di file yang menjalankan server, setelah listen:
//   import { startSelfPing } from "./utils/self-ping.js";
//   web.listen(port, () => { startSelfPing(); });
//
// Env: RENDER_EXTERNAL_URL (diisi Render otomatis di web service; di lokal kosong, jadi fungsi ini tidak melakukan apa-apa).
//      SELF_PING_URL boleh diisi kalau mau memakai domain sendiri, SELF_PING=false untuk mematikan.
//
// Batasan: server yang SUDAH tidur tidak bisa membangunkan dirinya sendiri. Fungsi ini menjaga yang sedang hidup
// (mulai berjalan lagi tiap kali server start / deploy / di-restart Render).

const INTERVAL_MS = 10 * 60 * 1000;
const TIMEOUT_MS = 15 * 1000;

let timer = null;

export async function pingOnce(url, fetchFn = fetch) {
  try {
    const res = await fetchFn(`${url}/health`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { "user-agent": "self-ping" },
    });
    await res.body?.cancel?.().catch(() => {}); // isi tidak dipakai, lepaskan koneksinya
    if (!res.ok) console.warn(`[self-ping] ${url}/health -> ${res.status}`);
    return res.ok;
  } catch (e) {
    console.warn("[self-ping] gagal:", e?.message || e); // jangan pernah melempar: ping gagal tidak boleh menjatuhkan server
    return false;
  }
}

// Mengembalikan fungsi stop, atau null kalau tidak aktif. Dipanggil dua kali = tetap satu timer.
export function startSelfPing({
  url = process.env.SELF_PING_URL || process.env.RENDER_EXTERNAL_URL,
  intervalMs = INTERVAL_MS,
  fetchFn = fetch,
  enabled = process.env.SELF_PING !== "false",
} = {}) {
  if (!enabled || !url) return null;
  if (timer) return stopSelfPing;
  const base = String(url).replace(/\/+$/, "");
  timer = setInterval(() => {
    pingOnce(base, fetchFn);
  }, intervalMs);
  timer.unref(); // timer ini saja tidak boleh menahan proses (shutdown / test)
  return stopSelfPing;
}

export function stopSelfPing() {
  if (timer) clearInterval(timer);
  timer = null;
}
