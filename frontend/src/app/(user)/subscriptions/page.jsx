"use client";

import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  SettingsShell,
  SettingsSection,
} from "../../../components/settings-ui.jsx";
import QueryState from "../../../components/query-state.jsx";
import DataTable from "../../../components/data-table.jsx";
import UniversalTag from "../../../components/tag.jsx";
import Button from "../../../components/button.jsx";
import notify from "../../../lib/notify.js";
import { normalizeApiError } from "../../../lib/api/errors.js";
import { formatRupiah, formatDateTime } from "../../../lib/format.js";
import {
  subscriptionStatus,
  orderStatus,
  orderBanner,
  limitRows,
  isPermanentPro,
  isSubscription,
  usesProQuota,
} from "../../../lib/settings-utils.js";
import { useMe } from "../../../features/auth/hooks.js";
import {
  useSubscription,
  usePlans,
  useOrders,
  useOrder,
  useStartTrial,
  useCheckout,
} from "../../../features/user/subscription/hooks.js";
import { loadSnap } from "../../../features/user/subscription/snap.js";

// Anjuran dokumen: polling tiap +-3 detik (di hook), maksimal +-2 menit.
const POLL_MS = 2 * 60 * 1000;
const DEFAULT_TIMEZONE = "Asia/Jakarta";

const BANNER_CLASS = {
  info: "border-secondary/15 bg-surface",
  success: "border-secondary/15 bg-surface",
  warning: "border-accent/40 bg-accent/10",
  danger: "border-destructive/40 bg-destructive/10",
};

const planLabel = (code, plans) => {
  const plan = plans?.find((p) => p.code === code);
  if (plan?.name) return plan.name;
  if (plan?.days) return `PRO ${plan.days} hari`;
  return code ?? "-";
};

/*
  Membuka popup Snap untuk satu order. Mengembalikan promise yang selesai begitu
  popup dibuka (bukan saat dibayar). Di SEMUA callback Snap, hasilnya sama:
  mulai polling order. onSuccess di browser bukan bukti bayar; server yang
  memastikannya ke Midtrans.
*/
function makeSnapPay(plansData, onWatch) {
  return async ({ orderId, snapToken, redirectUrl }) => {
    const watchOrder = () => {
      if (orderId) onWatch({ orderId, until: Date.now() + POLL_MS });
    };

    if (plansData?.snapUrl && plansData?.clientKey && snapToken) {
      const snap = await loadSnap({
        url: plansData.snapUrl,
        clientKey: plansData.clientKey,
      });

      snap.pay(snapToken, {
        onSuccess: watchOrder,
        onPending: watchOrder,
        onError: watchOrder,
        onClose: watchOrder,
      });
      return;
    }

    // Cadangan: halaman bayar Midtrans di tab baru
    if (redirectUrl) {
      window.open(redirectUrl, "_blank", "noopener,noreferrer");
      watchOrder();
      return;
    }

    throw new Error(
      "Halaman pembayaran belum bisa dibuka. Coba lagi sebentar lagi.",
    );
  };
}

function Info({ label, children }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <span className="text-xs text-secondary/60">{label}</span>
      <span className="break-words">{children || "-"}</span>
    </div>
  );
}

/* ----------------------------- Banner pembayaran ----------------------------- */

function PaymentWatcher({ watch, onDismiss }) {
  const queryClient = useQueryClient();
  const { data: order } = useOrder(watch.orderId, { pollUntil: watch.until });

  const [, setTick] = useState(0);
  const handled = useRef(null);

  // Render ulang saat batas polling lewat, supaya pesan "belum terkonfirmasi" muncul
  useEffect(() => {
    const wait = watch.until - Date.now();
    if (wait <= 0) return undefined;

    const timer = setTimeout(() => setTick((n) => n + 1), wait + 50);
    return () => clearTimeout(timer);
  }, [watch.until]);

  // Tiap perubahan status ditangani sekali saja
  useEffect(() => {
    if (!order?.status) return;

    const signature = `${order.id}:${order.status}`;
    if (handled.current === signature) return;
    handled.current = signature;

    if (order.status === "PAID") {
      // Respons order sudah membawa subscription terbaru: pasang langsung ke cache
      // supaya halaman berubah seketika, lalu ambil ulang untuk memastikan.
      if (isSubscription(order.subscription)) {
        queryClient.setQueryData(["subscription"], order.subscription);
      }
      queryClient.invalidateQueries({ queryKey: ["subscription"] });
      queryClient.invalidateQueries({ queryKey: ["me"] });
      notify.success("Pembayaran berhasil. Langganan PRO aktif.");
    } else if (order.status !== "PENDING") {
      queryClient.invalidateQueries({ queryKey: ["subscription", "orders"] });
    }
  }, [order?.id, order?.status]);

  const timedOut = order?.status === "PENDING" && Date.now() >= watch.until;
  const banner = orderBanner(order?.status, timedOut);

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-start justify-between gap-3 rounded-xl border p-3 text-sm ${
        BANNER_CLASS[banner.tone] ?? BANNER_CLASS.info
      }`}
    >
      <p>{banner.text}</p>
      <button
        type="button"
        onClick={onDismiss}
        className="shrink-0 cursor-pointer text-secondary/60 transition-colors hover:text-secondary"
      >
        Tutup
      </button>
    </div>
  );
}

/* --------------------------------- Status --------------------------------- */

function StatusSection({ sub, timezone }) {
  const status = subscriptionStatus(sub.status);
  const permanent = isPermanentPro(sub);

  const planName =
    sub.plan === "PRO"
      ? "PRO"
      : sub.plan === "TRIAL"
        ? "Trial"
        : "Belum ada paket";

  return (
    <SettingsSection title="Langganan">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-lg font-medium">{planName}</span>
        <UniversalTag {...status.tone}>{status.label}</UniversalTag>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Info label="Berlaku sampai">
          {permanent
            ? "Permanen"
            : sub.ends_at
              ? formatDateTime(sub.ends_at, timezone)
              : null}
        </Info>
        <Info label="Sisa waktu">
          {sub.days_left != null ? `${sub.days_left} hari` : null}
        </Info>
      </div>

      {sub.status === "NONE" && (
        <p className="text-sm text-secondary/70">
          Anda belum memilih paket. Akun memakai kuota gratis, dan fitur lain
          hanya bisa dibaca.
        </p>
      )}

      {sub.status === "EXPIRED" && (
        <p className="text-sm text-secondary/70">
          Masa aktif sudah berakhir. Data tetap bisa dilihat, tapi menambah atau
          mengubah data dibatasi sampai Anda berlangganan lagi.
        </p>
      )}
    </SettingsSection>
  );
}

/* ----------------------------------- Kuota ----------------------------------- */

function QuotaSection({ sub }) {
  const rows = limitRows(sub.limits);
  if (rows.length === 0) return null;

  return (
    <SettingsSection
      title="Kuota"
      description={
        usesProQuota(sub)
          ? "Trial dan PRO memakai kuota PRO."
          : "Akun tanpa langganan aktif memakai kuota gratis."
      }
    >
      <dl className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
        {rows.map((row) => (
          <div
            key={row.key}
            className="flex items-center justify-between gap-3 border-b border-secondary/10 pb-2 text-sm"
          >
            <dt className="text-secondary/70">{row.label}</dt>
            <dd className="font-medium">{row.value}</dd>
          </div>
        ))}
      </dl>
    </SettingsSection>
  );
}

/* ------------------------------ Trial dan beli PRO ------------------------------ */

function PlansSection({ sub, plansQuery, pay }) {
  const startTrial = useStartTrial();
  const checkout = useCheckout();

  const [buying, setBuying] = useState(null);
  const [trialUnavailable, setTrialUnavailable] = useState(false);
  const permanent = isPermanentPro(sub);

  const handleTrial = async () => {
    try {
      await startTrial.mutateAsync();
      notify.success("Trial 7 hari dimulai.");
    } catch (error) {
      const apiError = normalizeApiError(error);

      // Trial sudah pernah dipakai / akun sudah punya paket: sembunyikan tombolnya
      if (apiError.code === "TRIAL_NOT_AVAILABLE") setTrialUnavailable(true);

      notify.error(apiError.message);
    }
  };

  // Menekan Beli berkali-kali aman: server mengembalikan order PENDING yang sama
  const handleBuy = async (planCode) => {
    if (buying) return;

    setBuying(planCode);

    try {
      const result = await checkout.mutateAsync({ planCode });
      await pay(result);
    } catch (error) {
      notify.error(normalizeApiError(error).message);
    } finally {
      setBuying(null);
    }
  };

  return (
    <>
      {sub.status === "NONE" && !trialUnavailable && (
        <SettingsSection
          title="Coba gratis"
          description="Pakai semua fitur dengan kuota PRO selama 7 hari."
        >
          <div className="flex justify-end">
            <Button
              type="button"
              label={startTrial.isPending ? "Memulai..." : "Coba gratis 7 hari"}
              disabled={startTrial.isPending}
              onClick={handleTrial}
            />
          </div>
        </SettingsSection>
      )}

      <SettingsSection
        title="Beli PRO"
        description="Sekali bayar, tanpa perpanjangan otomatis. Masa PRO menumpuk: sisa masa aktif tidak hangus, pembelian baru ditambahkan di belakangnya."
      >
        {permanent ? (
          <p className="text-sm text-secondary/70">
            Akun Anda sudah PRO permanen, tidak perlu membeli lagi.
          </p>
        ) : (
          <QueryState
            isLoading={plansQuery.isLoading}
            data={plansQuery.data}
            onRetry={plansQuery.refetch}
            retrying={plansQuery.isFetching}
            message="Daftar paket tidak bisa dimuat."
          >
            {(data) =>
              data.plans.length === 0 ? (
                <p className="py-4 text-center text-secondary/70">
                  Belum ada paket yang bisa dibeli.
                </p>
              ) : (
                <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {data.plans.map((plan) => (
                    <li
                      key={plan.code}
                      className="flex flex-col gap-3 rounded-xl border border-secondary/15 bg-surface p-4"
                    >
                      <div className="flex flex-col gap-0.5">
                        <span className="font-medium">
                          {planLabel(plan.code, data.plans)}
                        </span>
                        {plan.days != null && (
                          <span className="text-sm text-secondary/60">
                            {plan.days} hari
                          </span>
                        )}
                      </div>

                      <span className="text-xl font-semibold">
                        {plan.price != null ? formatRupiah(plan.price) : "-"}
                      </span>

                      <Button
                        type="button"
                        label={buying === plan.code ? "Membuka..." : "Beli"}
                        className="w-full"
                        disabled={buying !== null}
                        onClick={() => handleBuy(plan.code)}
                      />
                    </li>
                  ))}
                </ul>
              )
            }
          </QueryState>
        )}
      </SettingsSection>
    </>
  );
}

/* --------------------------------- Riwayat --------------------------------- */

function OrdersSection({ plans, timezone, pay }) {
  const { data, isLoading, isFetching, refetch } = useOrders();
  const [continuing, setContinuing] = useState(null);

  const handleContinue = async (order) => {
    setContinuing(order.id);

    try {
      await pay({
        orderId: order.id,
        snapToken: order.snapToken,
        redirectUrl: order.redirectUrl,
      });
    } catch (error) {
      notify.error(normalizeApiError(error).message);
    } finally {
      setContinuing(null);
    }
  };

  const columns = [
    {
      header: "Tanggal",
      align: "left",
      render: (order) =>
        order.createdAt ? formatDateTime(order.createdAt, timezone) : "-",
    },
    {
      header: "Paket",
      align: "left",
      primary: true, // judul card di mobile
      render: (order) => planLabel(order.planCode, plans),
    },
    {
      header: "Jumlah",
      render: (order) =>
        order.amount == null ? "-" : formatRupiah(order.amount),
    },
    {
      header: "Status",
      render: (order) => {
        const status = orderStatus(order.status);
        return <UniversalTag {...status.tone}>{status.label}</UniversalTag>;
      },
    },
    {
      header: "Aksi",
      actions: true,
      render: (order) =>
        order.status === "PENDING" && (order.snapToken || order.redirectUrl) ? (
          <Button
            secondary
            label={continuing === order.id ? "Membuka..." : "Lanjutkan"}
            disabled={continuing !== null}
            onClick={() => handleContinue(order)}
          />
        ) : null,
    },
  ];

  return (
    <SettingsSection
      title="Riwayat pembelian"
      description="50 pembelian terakhir. Yang belum dibayar bisa dilanjutkan dari sini."
    >
      <QueryState
        isLoading={isLoading}
        data={data}
        onRetry={refetch}
        retrying={isFetching}
        message="Riwayat pembelian tidak bisa dimuat."
      >
        {(orders) =>
          orders.length === 0 ? (
            <p className="py-6 text-center text-secondary/70">
              Belum ada pembelian.
            </p>
          ) : (
            <DataTable
              accentHeader
              columns={columns}
              data={orders}
              rowKey={(order) => order.id}
            />
          )
        }
      </QueryState>
    </SettingsSection>
  );
}

/* ---------------------------------- Halaman ---------------------------------- */

export default function SubscriptionsPage() {
  const { data: me } = useMe();
  const timezone = me?.timezone ?? DEFAULT_TIMEZONE;

  const subQuery = useSubscription();
  const plansQuery = usePlans();

  // { orderId, until }: order yang sedang dipantau setelah popup Snap dibuka
  const [watch, setWatch] = useState(null);
  const pay = makeSnapPay(plansQuery.data, setWatch);

  return (
    <SettingsShell wide>
      <QueryState
        isLoading={subQuery.isLoading}
        data={subQuery.data}
        onRetry={subQuery.refetch}
        retrying={subQuery.isFetching}
        message="Data langganan tidak bisa dimuat."
      >
        {(sub) => (
          <>
            {watch && (
              <PaymentWatcher
                key={`${watch.orderId}:${watch.until}`}
                watch={watch}
                onDismiss={() => setWatch(null)}
              />
            )}

            <StatusSection sub={sub} timezone={timezone} />
            <PlansSection sub={sub} plansQuery={plansQuery} pay={pay} />
            <QuotaSection sub={sub} />
            <OrdersSection
              plans={plansQuery.data?.plans}
              timezone={timezone}
              pay={pay}
            />
          </>
        )}
      </QueryState>
    </SettingsShell>
  );
}
