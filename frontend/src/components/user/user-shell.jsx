"use client";

import Sidebar from "./sidebar.jsx";
import Topbar from "./top-bar.jsx";
import AuthGuard from "../auth-guard.jsx";
import PlanPopup from "../plan-popup.jsx";
import { appData } from "../../data/app.js";

export default function UserShell({ children }) {
  return (
    <AuthGuard role="USER">
      {(user) => (
        <div className="flex min-h-dvh flex-col bg-surface md:flex-row">
          <Sidebar user={user} app={appData} />
          <div className="flex min-w-0 flex-1 flex-col">
            <Topbar user={user} />
            <main className="flex-1 p-4">{children}</main>
          </div>
          <PlanPopup />
        </div>
      )}
    </AuthGuard>
  );
}
