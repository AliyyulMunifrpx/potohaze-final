"use client";

import Sidebar from "../../../components/admin/sidebar.jsx";
import Topbar from "../../../components/user/top-bar.jsx";
import AuthGuard from "../../../components/auth-guard.jsx";
import { appData } from "../../../data/app.js";

export default function AdminLayout({ children }) {
  return (
    <AuthGuard role="SUPER_ADMIN">
      {(user) => (
        <div className="flex min-h-dvh flex-col bg-surface md:flex-row">
          <Sidebar user={user} app={appData} />
          <div className="flex min-w-0 flex-1 flex-col">
            <Topbar user={user} />
            <main className="flex-1 p-4 ">{children}</main>
          </div>
        </div>
      )}
    </AuthGuard>
  );
}
