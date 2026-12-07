import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import PageMessage from "../components/PageMessage";
import Reveal from "../components/Reveal";
import { useAuth } from "../auth/useAuth";

const MESSAGES = {
  INVALID_CREDENTIALS: "Wrong username or password.",
  TOO_MANY_REQUESTS: "Too many attempts. Wait a minute and try again.",
  NETWORK_ERROR: "No connection to the server. Check your network.",
  BACKEND_UNREACHABLE: "The server is not responding. Try again shortly.",
};

// Only same-app paths, never "//evil.com" (open redirect)
function safeTarget(from) {
  return typeof from === "string" && from.startsWith("/") && !from.startsWith("//") && from !== "/login" ? from : "/";
}

export default function LoginPage() {
  const { status, login, expired } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ username: "", password: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (status === "loading") return <PageMessage title="Loading…" />;
  if (status === "authenticated") return <Navigate to={safeTarget(location.state?.from)} replace />;

  const update = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.username.trim() || !form.password) return setError("Enter your username and password.");
    setSubmitting(true);
    setError("");
    try {
      await login(form.username.trim(), form.password);
      navigate(safeTarget(location.state?.from), { replace: true });
    } catch (err) {
      setError(MESSAGES[err.code] || err.message || "Login failed.");
      setSubmitting(false);
    }
  };

  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <Reveal className="glass w-full max-w-sm p-8">
        <h1 className="text-2xl font-semibold tracking-tight">
          Husk<span className="text-husk">Ledger</span>
        </h1>
        <p className="mt-1 text-sm text-white/50">Sign in to enter today&apos;s figures.</p>

        {expired && !error && (
          <p role="status" className="alert-warn mt-4">
            Your session ended. Please sign in again.
          </p>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <label className="block text-sm text-white/70">
            Username
            <input
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck="false"
              maxLength={150}
              value={form.username}
              onChange={update("username")}
              className="field mt-1"
            />
          </label>
          <label className="block text-sm text-white/70">
            Password
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              maxLength={128}
              value={form.password}
              onChange={update("password")}
              className="field mt-1"
            />
          </label>
          {error && (
            <p role="alert" className="alert-error">
              {error}
            </p>
          )}
          <button type="submit" disabled={submitting} className="btn-metal w-full">
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </Reveal>
    </main>
  );
}
