import { ResponseError } from "../error/response-error.js";
import { normalizePhone } from "./customer-normalize.js";
import { assertQuota } from "./plan-access.js";

// Dipanggil DI DALAM transaksi pembuatan booking (`tx` = client transaksi Prisma, `user` = akun yang login).
// Hasilnya dipakai sebagai isi booking: customer_id + salinan name / whatsapp / client_source.
//
// 1) req.customer_id ada  -> pakai klien itu (harus milik user, dan datanya lengkap).
//                            Nama booking = nama klien.
// 2) nggak ada            -> cari klien dengan nomor WA yang sama:
//      - SUDAH ada  -> nama booking = nama klien; kalau client mengirim `name` -> 400 BOOKING_NAME_FORBIDDEN.
//                      Data klien tidak ditimpa; hanya "asal klien" dan "instansi" (organization) yang
//                      diisi kalau masih kosong.
//      - BELUM ada  -> klien baru dibuat dari `name` (wajib, kalau kosong 400 NAME_REQUIRED).
//                      Membuat klien baru memakai kuota klien (403 CUSTOMER_LIMIT_REACHED untuk akun FREE yang penuh);
//                      klien baru langsung dapat organization = university_or_agency booking.
export async function resolveCustomerForBooking(tx, user, req) {
  const userId = user.id;

  if (req.customer_id) {
    const c = await tx.customer.findFirst({
      where: { id: req.customer_id, user_id: userId },
      select: { id: true, name: true, whatsapp: true, source: true, organization: true },
    });
    if (!c) throw new ResponseError(404, "CUSTOMER_NOT_FOUND");

    // booking butuh nomor WA & asal klien; kalau data klien belum lengkap, lengkapi dulu
    const missing = [];
    if (!c.whatsapp) missing.push("whatsapp");
    if (!c.source) missing.push("source");
    if (missing.length) throw new ResponseError(400, "CUSTOMER_INCOMPLETE", { missing });

    if (!c.organization && req.university_or_agency) {
      await tx.customer.update({ where: { id: c.id }, data: { organization: req.university_or_agency } });
    }

    return { customer_id: c.id, name: c.name, whatsapp: c.whatsapp, client_source: c.source };
  }

  const whatsapp = normalizePhone(req.whatsapp);
  const sentName = req.name || undefined; // "" / null = nggak dikirim
  const existing = await tx.customer.findFirst({
    where: { user_id: userId, whatsapp },
    select: { id: true, name: true, source: true, organization: true },
  });

  if (existing) {
    if (sentName !== undefined) {
      throw new ResponseError(400, "BOOKING_NAME_FORBIDDEN", {
        customer_id: existing.id,
        customer_name: existing.name,
      });
    }
    const fill = {};
    if (!existing.source) fill.source = req.client_source;
    if (!existing.organization && req.university_or_agency) fill.organization = req.university_or_agency;
    if (Object.keys(fill).length) await tx.customer.update({ where: { id: existing.id }, data: fill });

    return { customer_id: existing.id, name: existing.name, whatsapp, client_source: req.client_source };
  }

  if (!sentName) throw new ResponseError(400, "NAME_REQUIRED");

  // klien baru = kuota klien terpakai
  const count = await tx.customer.count({ where: { user_id: userId } });
  assertQuota(user, "customer", count);

  // upsert (bukan create) supaya dua booking bersamaan dengan nomor baru yang sama nggak saling menabrak
  const c = await tx.customer.upsert({
    where: { user_id_whatsapp: { user_id: userId, whatsapp } },
    create: { user_id: userId, name: sentName, whatsapp, source: req.client_source, organization: req.university_or_agency },
    update: {},
    select: { id: true, name: true },
  });

  return { customer_id: c.id, name: c.name, whatsapp, client_source: req.client_source };
}
