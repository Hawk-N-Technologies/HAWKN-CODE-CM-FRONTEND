import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import Sidebar from "../components/layout/Sidebar";
import TopNavbar from "../components/layout/TopNavbar";
import BestPerformerBanner from "../components/bestPerformer/BestPerformerBanner";
import {
  NotificationProvider,
  useNotifications,
} from "../context/NotificationContext";

// P10: staff Overview page → that role's Best Performers page.
// The best-performer banner shows on these pages only (never for clients).
const BEST_PERFORMER_PAGES = {
  "/admin/dashboard": "/admin/best-performers",
  "/hr/dashboard": "/hr/best-performers",
  "/bd/dashboard": "/bd/best-performers",
  "/developer/dashboard": "/developer/best-performers",
  "/tester/dashboard": "/tester/best-performers",
  "/project-lead/dashboard": "/project-lead/best-performers",
};

function DashboardLayoutContent({ sections }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { unreadCount } = useNotifications();
  const { pathname } = useLocation();
  const bestPerformersPath = BEST_PERFORMER_PAGES[pathname.replace(/\/+$/, "")];

  return (
    <div className="flex h-screen overflow-hidden bg-cm-bg">
      <Sidebar
        sections={sections}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopNavbar
          onMenuClick={() => setIsSidebarOpen(true)}
          notificationCount={unreadCount}
        />

        <main
          id="main-content"
          tabIndex="-1"
          className="min-w-0 flex-1 overflow-y-auto p-4 sm:p-6 lg:p-7"
        >
          {bestPerformersPath && (
            <BestPerformerBanner listPath={bestPerformersPath} />
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}

function DashboardLayout({ sections = [] }) {
  const { role } = useAuth();

  return (
    <NotificationProvider enabled={Boolean(role)}>
      <DashboardLayoutContent sections={sections} />
    </NotificationProvider>
  );
}

export default DashboardLayout;
