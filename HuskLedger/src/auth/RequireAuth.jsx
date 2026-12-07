import { Navigate, useLocation } from "react-router-dom";
import PageMessage from "../components/PageMessage";
import { useAuth } from "./useAuth";

/**
 * Shows `children` only to a signed-in user whose role is in `roles` (all roles if omitted).
 * UI guard only: the backend checks every request again.
 */
export default function RequireAuth({ roles, children }) {
  const { status, user, error, refresh } = useAuth();
  const location = useLocation();

  if (status === "loading") return <PageMessage title="Loading…" />;
  if (status === "error") {
    return (
      <PageMessage title="Cannot reach the server" tone="error">
        <p>{error?.message}</p>
        <button type="button" onClick={refresh} className="btn-metal mt-5">
          Try again
        </button>
      </PageMessage>
    );
  }
  if (status !== "authenticated") return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}
