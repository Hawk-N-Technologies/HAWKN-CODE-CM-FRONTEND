import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { ROLES, ROLE_LABEL } from "../auth/roles";
import { useAuth } from "../auth/useAuth";
import { AREAS } from "../constants/locations";
import { useMediaQuery } from "../lib/useMediaQuery";
import NavIcon from "./NavIcon";

const ICONS = { YARD: "yard", MILL: "milling", LOADING: "loading" };
const NAV = [
  ...AREAS.map((a) => ({ to: a.path, label: a.label, icon: ICONS[a.key] })),
  { to: "/report", label: "Report", icon: "report" },
  { to: "/users", label: "Users", icon: "users", adminOnly: true },
];

// /yard, /yard/new, /entries/... under Yard etc.: the section stays lit on its entry pages.
const isOn = (pathname, to) => pathname === to || pathname.startsWith(`${to}/`);

// The lit item's background slides to the new item (spring); "reduce motion" turns it off (MotionConfig in App).
const SLIDE = { type: "spring", stiffness: 420, damping: 36, mass: 0.8 };

// Sidebar width choice, kept per browser. "" = automatic: icons only below 1440 px, full above.
const PREF_KEY = "hl.sidebar";
const readPref = () => {
  try {
    return window.localStorage.getItem(PREF_KEY) || "";
  } catch {
    return "";
  }
};
const savePref = (value) => {
  try {
    window.localStorage.setItem(PREF_KEY, value);
  } catch {
    // private mode or storage off: the choice lasts until reload
  }
};

/**
 * Signed-in layout.
 *   1024 px and wider: glass sidebar on the left (full, or icons only), page on the right.
 *   Narrower:          glass top bar (logo, Today, menu); the menu slides the same sidebar in from the left.
 */
export default function AppShell() {
  const desktop = useMediaQuery("(min-width: 1024px)");
  const wide = useMediaQuery("(min-width: 1440px)");
  const [pref, setPref] = useState(readPref);
  const rail = desktop && (pref ? pref === "rail" : !wide);
  const toggleRail = () => {
    const next = rail ? "full" : "rail";
    savePref(next);
    setPref(next);
  };

  return (
    <div className="min-h-dvh">
      {desktop ? (
        <aside
          className={`glass bg-ink/90 fixed inset-y-4 left-4 z-20 flex flex-col overflow-hidden transition-[width] duration-300 ease-out motion-reduce:transition-none ${rail ? "w-[4.5rem]" : "w-60"}`}
          data-testid="sidebar"
          data-rail={rail ? "true" : "false"}
        >
          <SidebarBody rail={rail} layoutKey="desktop" todayTestId="today-button" onToggleRail={toggleRail} />
        </aside>
      ) : (
        <MobileBar />
      )}
      <div className={desktop ? `transition-[padding] duration-300 ease-out motion-reduce:transition-none ${rail ? "pl-[5.5rem]" : "pl-64"}` : ""}>
        <main className="mx-auto max-w-6xl px-3 pt-6 pb-24 sm:px-4 lg:pt-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

/** Logo, Today, sections, Report, Users; user name and Log out at the bottom. */
function SidebarBody({ rail, layoutKey, todayTestId, onToggleRail, onNavigate, onClose }) {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const items = NAV.filter((item) => !item.adminOnly || user.role === ROLES.ADMIN);
  const label = `transition-opacity duration-200 motion-reduce:transition-none ${rail ? "pointer-events-none opacity-0" : "opacity-100"}`;

  return (
    <div className="flex h-full min-h-0 flex-col p-3">
      <div className="flex h-10 items-center justify-between gap-2 px-1.5">
        <Link to="/" onClick={onNavigate} className="overflow-hidden font-semibold tracking-tight whitespace-nowrap" aria-label="HuskLedger home">
          {rail ? (
            <span className="block w-9 text-center">
              H<span className="text-husk">L</span>
            </span>
          ) : (
            <>
              Husk<span className="text-husk">Ledger</span>
            </>
          )}
        </Link>
        {onClose && (
          <button type="button" onClick={onClose} className="btn-ghost inline-flex w-9 items-center justify-center px-0" aria-label="Close menu" autoFocus>
            <NavIcon name="close" className="size-4" />
          </button>
        )}
      </div>

      <Link
        to="/"
        onClick={onNavigate}
        aria-current={pathname === "/" ? "page" : undefined}
        title={rail ? "Today" : undefined}
        data-testid={todayTestId}
        className={`tab mt-4 inline-flex h-10 items-center gap-3 overflow-hidden whitespace-nowrap ${rail ? "justify-center px-0" : "px-3.5"} ${pathname === "/" ? "tab-on" : ""}`}
      >
        <NavIcon name="today" className="size-[1.125rem]" />
        <span className={rail ? "sr-only" : ""}>Today</span>
      </Link>

      <nav aria-label="Sections" className="mt-5 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden text-sm">
        {!rail && <p className="px-3 pb-1 text-[0.6875rem] font-medium tracking-[0.08em] text-white/35 uppercase">Sections</p>}
        {items.map((item) => {
          const on = isOn(pathname, item.to);
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              aria-current={on ? "page" : undefined}
              title={rail ? item.label : undefined}
              className={`side-link relative ${on ? "side-on" : ""} ${rail ? "justify-center px-0" : ""}`}
            >
              {on && <motion.span layoutId={`side-lit-${layoutKey}`} transition={SLIDE} className="side-lit" aria-hidden="true" />}
              <NavIcon name={item.icon} className="relative size-[1.125rem]" />
              <span className={`relative min-w-0 truncate ${label} ${rail ? "sr-only" : ""}`}>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-3 border-t border-white/10 pt-3">
        {!rail && (
          <p className="truncate px-2 pb-2 text-xs text-white/55" title={`${user.display_name} · ${ROLE_LABEL[user.role]}`}>
            {user.display_name} · {ROLE_LABEL[user.role]}
          </p>
        )}
        <div className={`flex gap-2 ${rail ? "flex-col items-center" : "items-center"}`}>
          <button
            type="button"
            onClick={logout}
            title={rail ? `Log out ${user.display_name}` : undefined}
            className={`btn-ghost inline-flex items-center gap-2 ${rail ? "w-10 justify-center px-0" : "flex-1 justify-center"}`}
          >
            <NavIcon name="logout" className="size-4" />
            <span className={rail ? "sr-only" : ""}>Log out</span>
          </button>
          {onToggleRail && (
            <button
              type="button"
              onClick={onToggleRail}
              aria-label={rail ? "Show labels" : "Icons only"}
              title={rail ? "Show labels" : "Icons only"}
              data-testid="sidebar-toggle"
              className="btn-ghost inline-flex w-10 items-center justify-center px-0"
            >
              <NavIcon name="collapse" className={`size-4 transition-transform duration-300 motion-reduce:transition-none ${rail ? "rotate-180" : ""}`} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Phone / tablet: top bar with the always-visible Today button; the menu opens the sidebar as a drawer. */
function MobileBar() {
  const { pathname } = useLocation();
  // The page the menu was opened on: any page change (a menu link, Back, Today) closes it by itself.
  const [openOn, setOpenOn] = useState(null);
  const open = openOn === pathname;
  const close = () => setOpenOn(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && setOpenOn(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <header className="glass bg-ink/90 sticky top-2 z-20 mx-3 mt-2 flex items-center justify-between gap-3 px-3 py-2 sm:mx-4 sm:top-4 sm:mt-4 sm:px-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOpenOn(pathname)}
            aria-label="Open menu"
            aria-expanded={open}
            aria-controls="side-drawer"
            className="btn-ghost inline-flex w-9 items-center justify-center px-0"
            data-testid="menu-button"
          >
            <NavIcon name="menu" className="size-[1.125rem]" />
          </button>
          <Link to="/" className="font-semibold tracking-tight">
            Husk<span className="text-husk">Ledger</span>
          </Link>
        </div>
        <Link
          to="/"
          aria-current={pathname === "/" ? "page" : undefined}
          className={`tab inline-flex items-center ${pathname === "/" ? "tab-on" : ""}`}
          data-testid="today-button"
        >
          Today
        </Link>
      </header>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              key="shade"
              className="fixed inset-0 z-30 bg-black/55"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={close}
              aria-hidden="true"
            />
            <motion.aside
              key="drawer"
              id="side-drawer"
              role="dialog"
              aria-modal="true"
              aria-label="Menu"
              className="glass bg-ink/95 fixed inset-y-2 left-2 z-40 w-[min(17rem,calc(100vw-3rem))]"
              initial={{ x: "-110%" }}
              animate={{ x: 0 }}
              exit={{ x: "-110%" }}
              transition={{ type: "spring", stiffness: 380, damping: 38 }}
              data-testid="drawer"
            >
              <SidebarBody rail={false} layoutKey="drawer" onNavigate={close} onClose={close} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
