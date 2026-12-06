import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import Sidebar from "../components/layout/Sidebar";
import TopNavbar from "../components/layout/TopNavbar";
import BestPerformerBanner from "../components/bestPerformer/BestPerformerBanner";
import BirthdayBanner from "../components/birthday/BirthdayBanner";
import { ROLES } from "../constants/roles";
import { CEO_NAV_SECTIONS } from "../routes/routeConfig";
import {
  NotificationProvider,
  useNotifications,
} from "../context/NotificationContext";

// P10: staff Overview page → that role's Best Performers page.
// The best-performer and birthday banners show on these pages only (never
// for clients).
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

        {/* relative: keeps absolutely positioned bits (screen-reader labels,
            popovers) inside this scroll area — without it they could stretch
            the browser page and leave blank space below the app */}
        <main
          id="main-content"
          tabIndex="-1"
          className="relative min-w-0 flex-1 overflow-y-auto p-4 sm:p-6 lg:p-7"
        >
          {bestPerformersPath && <BirthdayBanner />}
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

  // The CEO moves between Admin and HR pages, so always sees both menus
  const navSections = role === ROLES.CEO ? CEO_NAV_SECTIONS : sections;

  return (
    <NotificationProvider enabled={Boolean(role)}>
      <DashboardLayoutContent sections={navSections} />
    </NotificationProvider>
  );
}

export default DashboardLayout;
