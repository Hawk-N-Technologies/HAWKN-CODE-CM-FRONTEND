import { Navigate, Outlet } from "react-router-dom";
import { useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import Loader from "../components/common/Loader";

function ProtectedRoutes() {
  const { isAuthenticated, isAuthenticating, user } = useContext(AuthContext);

  if (isAuthenticating) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-cm-bg">
        <Loader context="page" label="Loading your workspace..." />
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoutes;
