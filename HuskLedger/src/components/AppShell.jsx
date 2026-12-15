import { Link, Outlet, useLocation } from "react-router-dom";
import { ROLES, ROLE_LABEL } from "../auth/roles";
import { useAuth } from "../auth/useAuth";
import { AREAS } from "../constants/locations";

const NAV = [
  ...AREAS.map((a) => ({ to: a.path, label: a.label })),
  { to: "/report", label: "Report" },
  { to: "/users", label: "Users", adminOnly: true },
];

// /yard, /yard/new, /entries/... under Yard etc.: the section stays lit on its entry pages.
const isOn = (pathname, to) => pathname === to || pathname.startsWith(`${to}/`);

export default function AppShell() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  return (
    <div className="mx-auto max-w-6xl px-3 pb-24 sm:px-4">
      <header className="glass bg-ink/90 sticky top-2 z-10 mt-2 px-3 py-2 sm:top-4 sm:mt-4 sm:px-5 sm:py-3">
        <div className="flex items-center justify-between gap-3">
          <Link to="/" className="font-semibold tracking-tight">
            Husk<span className="text-husk">Ledger</span>
          </Link>
          <div className="flex items-center gap-2 text-sm sm:gap-3">
            <Link to="/" aria-current={pathname === "/" ? "page" : undefined} className={`tab inline-flex items-center ${pathname === "/" ? "tab-on" : ""}`} data-testid="today-button">
              Today
            </Link>
            <span className="hidden text-white/60 md:inline">
              {user.display_name} · {ROLE_LABEL[user.role]}
            </span>
            <button type="button" onClick={logout} className="btn-ghost">
              Log out
            </button>
          </div>
        </div>
        <nav aria-label="Sections" className="-mx-1 mt-2 flex gap-1 overflow-x-auto px-1 pb-1 text-sm">
          {NAV.filter((item) => !item.adminOnly || user.role === ROLES.ADMIN).map((item) => (
            <Link
              key={item.to}
              to={item.to}
              aria-current={isOn(pathname, item.to) ? "page" : undefined}
              className={`nav-link shrink-0 whitespace-nowrap ${isOn(pathname, item.to) ? "nav-on" : ""}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mt-8">
        <Outlet />
      </main>
    </div>
  );
}
