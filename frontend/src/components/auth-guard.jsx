"use client";

import { useEffect } from "react";
import Link from "next/link.js";
import { useRouter } from "next/navigation";
import notify from "../lib/notify.js";
import { normalizeApiError } from "../lib/api/errors.js";
import { useMe } from "../features/auth/hooks.js";
import { LoadError } from "./query-state";

const LOGIN_PATH = "/auth/login";

// Beranda tiap role, dipakai saat role tidak cocok dengan group layout
const HOME_BY_ROLE = {
  USER: "/dashboard",
  SUPER_ADMIN: "/admin",
};

const statusOf = (err) => err?.response?.status ?? err?.status;

// 401 = belum login / session habis.
// 403 = akun dinonaktifkan / email belum diverifikasi (doc GET /users/me).
const isAuthError = (err) => [401, 403].includes(statusOf(err));

function Spinner() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-surface">
      <div className="size-10 animate-spin rounded-full border-2 border-secondary/20 border-t-secondary" />
    </div>
  );
}

/*
  Pasang di layout group:

  <AuthGuard role="USER">
    {(user) => <Shell user={user}>{children}</Shell>}
  </AuthGuard>

  `children` boleh berupa fungsi (menerima data user) atau elemen biasa.
  Memakai fungsi berarti file layout-nya harus "use client".
*/
export default function AuthGuard({ role, children }) {
  const router = useRouter();
  const { data: user, isLoading, error, refetch, isRefetching } = useMe();

  const authFailed = !user && isAuthError(error);
  const wrongRole = Boolean(user) && user.role !== role;

  // Belum login -> ke login. Untuk 403 pesannya ikut ditampilkan
  // (mis. "Akun dinonaktifkan").
  useEffect(() => {
    if (!authFailed) return;
    if (statusOf(error) === 403) {
      const apiError = normalizeApiError(error);
      notify.error(apiError.message);
    }
    router.replace(LOGIN_PATH);
  }, [authFailed, error, router]);

  // Login tapi role-nya bukan untuk group ini -> ke beranda rolenya
  useEffect(() => {
    if (!wrongRole) return;
    router.replace(HOME_BY_ROLE[user.role] ?? LOGIN_PATH);
  }, [wrongRole, user?.role, router]);

  // Error selain auth (jaringan, 5xx): jangan langsung ke login
  useEffect(() => {
    if (!error || isAuthError(error)) return;
    const apiError = normalizeApiError(error);
    notify.error(apiError.message);
  }, [error]);

  if (isLoading || authFailed || wrongRole) return <Spinner />;

  if (!user) {
    return (
      <LoadError
        message="Data akun tidak bisa dimuat."
        onRetry={refetch}
        retrying={isRefetching}
        className="min-h-dvh justify-center bg-surface px-4"
        buttonClassName="max-w-xs"
      >
        <Link
          href={LOGIN_PATH}
          className="text-center text-sm text-secondary/70 underline"
        >
          Kembali ke login
        </Link>
      </LoadError>
    );
  }

  return typeof children === "function" ? children(user) : children;
}
