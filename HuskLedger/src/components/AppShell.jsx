import { Link, Outlet, useLocation } from "react-router-dom";
import { ROLES, ROLE_LABEL } from "../auth/roles";
import { useAuth } from "../auth/useAuth";

const NAV = [
  { to: "/", label: "Bought Out - Husk Stock Report" },
  { to: "/master", label: "Husk Stock Master Report" },
  { to: "/milling-unit", label: "Milling Unit Husk Report" },
  { to: "/users", label: "Users", adminOnly: true },
];

export default function AppShell() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  return (
    <div className="mx-auto max-w-6xl px-4 pb-24">
      <header className="glass sticky top-4 z-10 mt-4 flex flex-wrap items-center justify-between gap-3 px-5 py-3">
        <div className="flex items-center gap-5">
          <Link to="/" className="font-semibold tracking-tight">
            Husk<span className="text-husk">Ledger</span>
          </Link>
          <nav className="flex flex-wrap gap-1 text-sm">
            {NAV.filter((item) => !item.adminOnly || user.role === ROLES.ADMIN).map((item) => (
              <Link key={item.to} to={item.to} aria-current={(pathname === item.to || (item.to === "/" && pathname === "/bought-out")) ? "page" : undefined} className={`nav-link ${(pathname === item.to || (item.to === "/" && pathname === "/bought-out")) ? "nav-on" : ""}`}>
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <Link to="/entries/new" className="btn-metal h-9 px-3">
            + New entry
          </Link>
          <span className="hidden text-white/60 sm:inline">
            {user.display_name} · {ROLE_LABEL[user.role]}
          </span>
          <button type="button" onClick={logout} className="btn-ghost">
            Log out
          </button>
        </div>
      </header>
      <main className="mt-10">
        <Outlet />
      </main>
    </div>
  );
}
