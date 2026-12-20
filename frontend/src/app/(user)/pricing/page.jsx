"use client";

// Halaman pilih paket + checkout PRO (Fintar) + status order setelah user kembali dari halaman bayar.
// Kartu paket memakai PackageItem (mode halaman langganan: onSelect + busyId).
// Jumlah "../" di import mengikuti kedalaman folder; sesuaikan kalau berbeda.
//
// Set FINTAR_RETURN_URL di backend ke URL halaman ini, supaya setelah bayar user kembali ke
// sini dengan ?order_id=... dan status order di-polling.

import { Suspense, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Button from "../../../components/button.jsx";
import QueryState from "../../../components/query-state.jsx";
import PackageItem, {
  PRO_FEATURES,
} from "../../../components/package-item.jsx";
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import { formatDate, formatRupiah } from "../../../lib/format.js";
import { useMe } from "../../../features/auth/hooks.js";
import { useSubscription } from "../../../features/user/subscription/hooks.js";
import {
  usePlans,
  useCheckout,
  useStartTrial,
  useSubscriptionOrder,
} from "../../../features/user/subscription/checkout-hooks.js";

const TRIAL_DAYS = 7;
const TRIAL_ID = "trial";

// Berhenti polling otomatis setelah ini (QRIS biasanya cepat; Virtual Account bisa lebih lama,
// user tetap bisa menekan "Cek status")
const POLL_MAX_MS = 2 * 60 * 1000;

// Teks kartu per paket dari server (harga, durasi, dan kode tetap dari GET /subscription/plans).
// Tambah / ubah teks paket cukup edit objek ini; paket tanpa entri dapat teks umum.
const PLAN_COPY = {
  PRO_365: {
    name: "Pro tahunan",
    cta: "Pilih tahunan",
    highlight: true,
    badge: "Hemat 60 hari",
  },
  PRO_30: {
    name: "Pro bulanan",
    cta: "Pilih bulanan",
  },
};

// Kartu server -> bentuk yang dibaca PackageItem. id = plan_code, jadi onSelect(id) langsung
// bisa dikirim ke checkout.
function toCardPlan(plan) {
  const copy = PLAN_COPY[plan.code] ?? {};

  return {
    id: plan.code,
    name: copy.name ?? plan.name,
    price: formatRupiah(plan.price),
    period: `/${plan.days} hari`,
    features: PRO_FEATURES,
    cta: copy.cta ?? "Pilih paket",
    highlight: copy.highlight,
    badge: copy.badge,
  };
}

const TRIAL_PLAN = {
  id: TRIAL_ID,
  name: "Coba gratis",
  price: "Gratis",
  period: `/${TRIAL_DAYS} hari`,
  features: [
    `Semua fitur PRO selama ${TRIAL_DAYS} hari, hanya bisa dipakai sekali`,
    ...PRO_FEATURES,
  ],
  cta: `Mulai coba gratis ${TRIAL_DAYS} hari`,
};

/* ------------------------------- Status akun ------------------------------- */

// Satu kalimat posisi paket sekarang (dari GET /subscription, fallback ke /me)
function statusLine(sub, timezone) {
  if (!sub) return null;

  if (sub.plan === "PRO" && !sub.pro_ends_at) {
    return "Akun Anda PRO permanen, tidak perlu membeli paket.";
  }

  const until = sub.ends_at ? formatDate(sub.ends_at, timezone) : null;
  const left = sub.days_left != null ? ` (${sub.days_left} hari lagi)` : "";

  if (sub.plan === "PRO" && sub.status === "ACTIVE") {
    return `PRO aktif sampai ${until}${left}. Membeli sekarang menambah masa PRO di belakang sisa masa Anda.`;
  }
  if (sub.plan === "TRIAL" && sub.status === "TRIAL") {
    return `Trial berjalan sampai ${until}${left}. Sisa trial ikut dihitung kalau Anda membeli PRO.`;
  }
  if (sub.status === "EXPIRED") {
    return "Masa langganan Anda sudah habis. Pilih paket untuk melanjutkan.";
  }

  return "Anda memakai paket gratis dengan kuota terbatas.";
}

/* ------------------------------- Status order ------------------------------- */

function OrderStatus({ orderId, timezone, onDismiss }) {
  const router = useRouter();
  const [stopped, setStopped] = useState(false);

  const { data, isLoading, isFetching, error, refetch } = useSubscriptionOrder(
    orderId,
    { poll: !stopped },
  );

  // Polling dibatasi waktunya
  useEffect(() => {
    setStopped(false);
    const timer = setTimeout(() => setStopped(true), POLL_MAX_MS);
    return () => clearTimeout(timer);
  }, [orderId]);

  // Sekali per rangkaian gagal, supaya polling yang gagal berulang tidak membanjiri toast
  const hasError = Boolean(error);
  useEffect(() => {
    if (hasError) notify.error(normalizeApiError(error).message);
  }, [hasError]);

  const order = data?.order;

  if (isLoading) {
    return (
      <div
        aria-busy="true"
        className="h-24 animate-pulse rounded-xl bg-secondary/10"
      />
    );
  }

  if (!order) {
    return (
      <div
        role="status"
        className="flex flex-col items-start gap-3 rounded-xl border border-secondary/15 bg-surface p-4"
      >
        <p>Status pembayaran tidak bisa dimuat.</p>
        <div className="flex gap-2">
          <Button
            type="button"
            label="Coba lagi"
            disabled={isFetching}
            onClick={() => refetch()}
          />
          <Button type="button" secondary label="Tutup" onClick={onDismiss} />
        </div>
      </div>
    );
  }

  const paidUntil = order.applied_ends_at ?? data.subscription?.ends_at;

  let view;
  if (order.status === "PAID") {
    view = {
      title: "Pembayaran berhasil",
      body: paidUntil
        ? `Masa PRO Anda aktif sampai ${formatDate(paidUntil, timezone)}.`
        : "Pembayaran sudah tercatat.",
      accent: true,
      actions: (
        <Button
          type="button"
          label="Ke dashboard"
          onClick={() => router.push("/dashboard")}
        />
      ),
    };
  } else if (order.status === "PENDING" && !stopped) {
    view = {
      title: "Menunggu konfirmasi pembayaran",
      body: "Kalau Anda sudah membayar, status akan diperbarui otomatis. Jangan tutup halaman ini.",
    };
  } else if (order.status === "PENDING") {
    view = {
      title: "Pembayaran belum terkonfirmasi",
      body: "Kalau Anda sudah membayar, tunggu sebentar lalu cek status lagi. Transfer Virtual Account bisa lebih lama.",
      actions: (
        <>
          <Button
            type="button"
            label={isFetching ? "Memeriksa..." : "Cek status"}
            disabled={isFetching}
            onClick={() => {
              setStopped(false);
              refetch();
            }}
          />
          {order.checkout_url && (
            <Button
              type="button"
              secondary
              label="Lanjutkan pembayaran"
              onClick={() => {
                window.location.href = order.checkout_url;
              }}
            />
          )}
        </>
      ),
    };
  } else if (order.status === "FAILED") {
    view = {
      title: "Pembayaran gagal",
      body: "Kalau uang Anda sudah terpotong, status akan diperbarui otomatis. Kalau belum, silakan pilih paket lagi.",
      actions: (
        <Button type="button" label="Pilih paket lagi" onClick={onDismiss} />
      ),
    };
  } else if (order.status === "EXPIRED") {
    view = {
      title: "Masa pembayaran habis",
      body: "Order ini kedaluwarsa tanpa pembayaran. Pilih paket lagi untuk membuat order baru.",
      actions: (
        <Button type="button" label="Pilih paket lagi" onClick={onDismiss} />
      ),
    };
  } else if (order.status === "CANCELLED") {
    view = {
      title: "Pembayaran dibatalkan",
      body: "Order ini dibatalkan. Pilih paket lagi kalau ingin melanjutkan.",
      actions: (
        <Button type="button" label="Pilih paket lagi" onClick={onDismiss} />
      ),
    };
  } else {
    // NEEDS_REVIEW: dicek manual, akses tidak diubah otomatis
    view = {
      title: "Pembayaran perlu dicek",
      body: "Kami perlu memeriksa pembayaran ini secara manual. Simpan nomor order di bawah dan hubungi kami.",
    };
  }

  return (
    <div
      role="status"
      className={`flex flex-col gap-2 rounded-xl border bg-surface p-4 ${
        view.accent ? "border-accent" : "border-secondary/15"
      }`}
    >
      <h2 className="font-medium">{view.title}</h2>
      <p className="text-sm text-secondary/80">{view.body}</p>
      <p className="break-all text-xs text-secondary/50">
        No. order: {order.id}
      </p>
      {view.actions && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {view.actions}
        </div>
      )}
    </div>
  );
}

/* ----------------------------------- Halaman ----------------------------------- */

function PricingContent() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const orderId = params.get("order_id");

  const { data: user, refetch: refetchMe } = useMe();
  const { data: sub, refetch: refetchSub } = useSubscription();
  const plansQuery = usePlans();
  const checkoutMutation = useCheckout();
  const startTrialMutation = useStartTrial();

  const [pendingCode, setPendingCode] = useState(null);

  const timezone = user?.timezone ?? "Asia/Jakarta";

  // Status paket: GET /subscription kalau sudah termuat, kalau belum dari /me
  const account = sub ?? user;
  const isPermanentPro = account?.plan === "PRO" && !account?.pro_ends_at;

  // Paket coba gratis hanya untuk yang belum pernah trial. Docs: start-trial hanya dari plan
  // NONE (selain itu 409 TRIAL_NOT_AVAILABLE), jadi akun yang sudah PRO tidak ditawari.
  const canTrial =
    Boolean(user) && !user.trial_ends_at && (user.plan ?? "NONE") === "NONE";

  const dismissOrder = () => router.replace(pathname);

  const handleBuy = async (planCode) => {
    if (pendingCode || isPermanentPro) return;

    setPendingCode(planCode);

    try {
      const order = await checkoutMutation.mutateAsync({ planCode });

      if (!order?.checkout_url) {
        notify.error("Link pembayaran tidak tersedia, coba lagi.");
        setPendingCode(null);
        return;
      }

      // Pindah ke halaman bayar Fintar. Tombol tetap sibuk sampai halaman berganti.
      window.location.href = order.checkout_url;
    } catch (err) {
      const apiError = normalizeApiError(err);
      notify.error(apiError.message);

      // Akun ternyata PRO permanen: muat ulang supaya kartu beli ikut hilang
      if (apiError.code === "PLAN_ALREADY_PERMANENT") {
        refetchSub();
        refetchMe();
      }

      setPendingCode(null);
    }
  };

  const handleTrial = async () => {
    if (startTrialMutation.isPending) return;

    try {
      await startTrialMutation.mutateAsync();
      notify.success(`Trial ${TRIAL_DAYS} hari dimulai.`);
      router.push("/dashboard");
    } catch (err) {
      const apiError = normalizeApiError(err);
      notify.error(apiError.message);

      // TRIAL_NOT_AVAILABLE dan sejenisnya: muat ulang supaya kartu trial hilang
      refetchSub();
      refetchMe();
    }
  };

  // PackageItem (mode halaman langganan): id kartu = plan_code, atau "trial"
  const handleSelect = (id) =>
    id === TRIAL_ID ? handleTrial() : handleBuy(id);
  const busyId =
    pendingCode ?? (startTrialMutation.isPending ? TRIAL_ID : null);

  const line = statusLine(account, timezone);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-3">
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold">Pilih Paket</h1>
        {line && <p className="text-sm text-secondary/70">{line}</p>}
      </div>

      {orderId && (
        <OrderStatus
          orderId={orderId}
          timezone={timezone}
          onDismiss={dismissOrder}
        />
      )}

      {!isPermanentPro && (
        <QueryState
          isLoading={plansQuery.isLoading}
          data={plansQuery.data}
          onRetry={plansQuery.refetch}
          retrying={plansQuery.isFetching}
          message="Daftar paket tidak bisa dimuat."
        >
          {(plans) => {
            // Urutan seperti di landing page: trial (kalau ada), paket sorotan, lalu lainnya
            const cards = plans.map(toCardPlan);
            const ordered = [
              ...cards.filter((plan) => plan.highlight),
              ...cards.filter((plan) => !plan.highlight),
            ];

            return (
              <PackageItem
                plans={canTrial ? [TRIAL_PLAN, ...ordered] : ordered}
                onSelect={handleSelect}
                busyId={busyId}
              />
            );
          }}
        </QueryState>
      )}

      <p className="text-center text-xs text-secondary/60">
        Sekali bayar, tanpa perpanjangan otomatis. Metode pembayaran dipilih di
        halaman pembayaran berikutnya. Masa PRO menumpuk: membeli saat PRO masih
        aktif menambah masa di belakang sisa masa Anda.
      </p>
    </div>
  );
}

export default function PricingPage() {
  // useSearchParams (order_id) butuh Suspense di App Router
  return (
    <Suspense fallback={null}>
      <PricingContent />
    </Suspense>
  );
}
