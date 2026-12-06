// Helper tanggal-jam untuk form. Server menyimpan UTC dan MEWAJIBKAN offset di
// request, jadi nilai dari <input type="datetime-local"> (jam dinding di zona
// user, tanpa offset) harus diubah ke instan UTC dengan zona IANA user.
//
// Jangan pakai new Date("2026-12-01T09:00"): itu memakai zona browser, bukan
// zona akun user.

const formatters = new Map();

function formatterFor(timeZone) {
  if (!formatters.has(timeZone)) {
    formatters.set(
      timeZone,
      new Intl.DateTimeFormat("en-US", {
        timeZone,
        hourCycle: "h23", // jam 00-23 (hour12:false bisa menghasilkan "24")
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }),
    );
  }
  return formatters.get(timeZone);
}

function zonedParts(ms, timeZone) {
  return Object.fromEntries(
    formatterFor(timeZone)
      .formatToParts(new Date(ms))
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, Number(part.value)]),
  );
}

// Selisih (zona - UTC) pada instan `ms`, dalam milidetik.
function offsetMs(ms, timeZone) {
  const p = zonedParts(ms, timeZone);
  const asUtc = Date.UTC(
    p.year,
    p.month - 1,
    p.day,
    p.hour,
    p.minute,
    p.second,
  );
  return asUtc - Math.floor(ms / 1000) * 1000;
}

// "2026-12-01T09:00" -> milidetik, dibaca sebagai jam dinding (bukan zona apa pun).
// Cocok untuk membandingkan atau menggeser dua nilai input.
export function localToMs(local) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(local ?? "");
  if (!m) return NaN;
  return Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
}

// Geser jam dinding, mis. shiftLocal("2026-12-01T09:00", 2 * 3600 * 1000).
export function shiftLocal(local, deltaMs) {
  return new Date(localToMs(local) + deltaMs).toISOString().slice(0, 16);
}

// Jam dinding di zona `timeZone` -> ISO UTC untuk dikirim ke server.
// zonedLocalToIso("2026-12-01T09:00", "Asia/Jakarta") -> "2026-12-01T02:00:00.000Z"
export function zonedLocalToIso(local, timeZone) {
  const wall = localToMs(local);
  if (Number.isNaN(wall))
    throw new Error("Format tanggal dan jam tidak valid.");

  // Dua putaran supaya benar juga di sekitar perpindahan jam musim (DST)
  let utc = wall - offsetMs(wall, timeZone);
  utc = wall - offsetMs(utc, timeZone);

  return new Date(utc).toISOString();
}

// ISO UTC dari server -> nilai <input type="datetime-local"> di zona user.
// isoToZonedLocal("2026-12-01T02:00:00.000Z", "Asia/Jakarta") -> "2026-12-01T09:00"
export function isoToZonedLocal(iso, timeZone) {
  const p = zonedParts(new Date(iso).getTime(), timeZone);
  const pad = (n) => String(n).padStart(2, "0");

  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}`;
}

export function nowLocal(timeZone) {
  return isoToZonedLocal(new Date().toISOString(), timeZone);
}

const ZONE_LABELS = {
  "Asia/Jakarta": "WIB",
  "Asia/Makassar": "WITA",
  "Asia/Jayapura": "WIT",
};

export const zoneLabel = (timeZone) => ZONE_LABELS[timeZone] ?? timeZone;
