import { Link, Outlet } from "react-router-dom";
import { ROLE_LABEL } from "../auth/roles";
import { useAuth } from "../auth/useAuth";

export default function AppShell() {
  const { user, logout } = useAuth();
  return (
    <div className="mx-auto max-w-6xl px-4 pb-24">
      <header className="glass sticky top-4 z-10 mt-4 flex items-center justify-between px-5 py-3">
        <Link to="/" className="font-semibold tracking-tight">
          Husk<span className="text-husk">Ledger</span>
        </Link>
        <div className="flex items-center gap-4 text-sm">
          <span className="text-white/60">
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
