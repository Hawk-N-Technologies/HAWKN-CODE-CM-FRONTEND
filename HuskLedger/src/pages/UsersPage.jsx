import { useState } from "react";
import { createUser, listUsers, updateUser } from "../api/users";
import { ROLES, ROLE_LABEL } from "../auth/roles";
import { useAuth } from "../auth/useAuth";
import Reveal from "../components/Reveal";
import { fieldErrors } from "../lib/entryForm";
import { useLoad } from "../lib/useLoad";

const EMPTY = { username: "", first_name: "", last_name: "", role: ROLES.USER, password: "" };
const lastLogin = (iso) =>
  iso ? new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) : "Never";

/** /users (admin only): add users, reset passwords, switch role, deactivate. Same design as AMPL. */
export default function UsersPage() {
  const { user: me } = useAuth();
  const users = useLoad("users", listUsers);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [reset, setReset] = useState(null); // { id, password, error }
  const [notice, setNotice] = useState(null); // { ok, text }
  const [busy, setBusy] = useState(false);

  // Runs one change; shows the server's message; reloads the list. Returns the error, or null.
  const act = async (action) => {
    setBusy(true);
    setNotice(null);
    try {
      const response = await action();
      setNotice({ ok: true, text: response.message });
      users.reload();
      return null;
    } catch (error) {
      setNotice({ ok: false, text: error.message });
      return error;
    } finally {
      setBusy(false);
    }
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    setErrors({});
    const error = await act(() => createUser({ ...form, username: form.username.trim() }));
    if (error) setErrors(fieldErrors(error));
    else setForm(EMPTY);
  };

  const handleReset = async (event) => {
    event.preventDefault();
    const error = await act(() => updateUser(reset.id, { password: reset.password }));
    setReset(error ? { ...reset, error: fieldErrors(error).password || error.message } : null);
  };

  const set = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    setErrors((prev) => ({ ...prev, [field]: undefined })); // an edited field drops its old error
  };

  return (
    <>
      <Reveal>
        <h1 className="text-3xl font-semibold tracking-tight">Users</h1>
        <p className="mt-1 text-sm text-white/50">
          Passwords: at least 10 characters, not only numbers, not a common password. Share them in person, not by chat.
        </p>
      </Reveal>

      {notice && (
        <p role={notice.ok ? "status" : "alert"} className={`mt-6 ${notice.ok ? "alert-ok" : "alert-error"}`}>
          {notice.text}
        </p>
      )}

      <Reveal>
        <form onSubmit={handleCreate} noValidate className="glass mt-6 grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-6 lg:items-start">
          <Field label="Username" error={errors.username}>
            <input autoComplete="off" autoCapitalize="none" spellCheck="false" maxLength={150} value={form.username} onChange={set("username")} className="field mt-1" />
          </Field>
          <Field label="First name" error={errors.first_name}>
            <input maxLength={150} value={form.first_name} onChange={set("first_name")} className="field mt-1" />
          </Field>
          <Field label="Last name" error={errors.last_name}>
            <input maxLength={150} value={form.last_name} onChange={set("last_name")} className="field mt-1" />
          </Field>
          <Field label="Role" error={errors.role}>
            <select value={form.role} onChange={set("role")} className="field mt-1">
              <option value={ROLES.USER}>{ROLE_LABEL[ROLES.USER]}</option>
              <option value={ROLES.ADMIN}>{ROLE_LABEL[ROLES.ADMIN]}</option>
            </select>
          </Field>
          <Field label="Password" error={errors.password}>
            <input type="password" autoComplete="new-password" maxLength={128} value={form.password} onChange={set("password")} className="field mt-1" />
          </Field>
          <button type="submit" disabled={busy || !form.username.trim() || !form.password} className="btn-metal lg:mt-6">
            Add user
          </button>
        </form>
      </Reveal>

      <Reveal className="mt-8">
        {users.loading && <p className="text-sm text-white/50">Loading…</p>}
        {users.error && <p role="alert" className="alert-error">{users.error.message}</p>}
        {users.data && (
          <div className="glass overflow-x-auto" data-lenis-prevent>
            <table className="data-table" data-testid="users-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Role</th>
                  <th>Last login</th>
                  <th>Status</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {users.data.map((row) => {
                  const isMe = row.id === me.id;
                  const other = row.role === ROLES.ADMIN ? ROLES.USER : ROLES.ADMIN;
                  return (
                    <tr key={row.id} className="align-top">
                      <td>
                        <span className="font-medium">{row.display_name}</span>
                        <span className="block text-xs text-white/50">
                          {row.username}
                          {isMe && " (you)"}
                        </span>
                      </td>
                      <td>{ROLE_LABEL[row.role] || row.role}</td>
                      <td className="text-white/60">{lastLogin(row.last_login)}</td>
                      <td>
                        <span className={row.is_active ? "pill-in" : "pill-off"}>{row.is_active ? "Active" : "Inactive"}</span>
                      </td>
                      <td className="text-right">
                        {reset?.id === row.id ? (
                          <form onSubmit={handleReset} className="inline-flex flex-col items-end gap-1">
                            <span className="flex gap-2">
                              <input type="password" autoComplete="new-password" maxLength={128} placeholder="New password" aria-label={`New password for ${row.username}`} value={reset.password} onChange={(e) => setReset({ ...reset, password: e.target.value, error: null })} className="field h-9 w-48" />
                              <button type="submit" disabled={busy || !reset.password} className="btn-metal h-9 px-3">
                                Save
                              </button>
                              <button type="button" onClick={() => setReset(null)} className="btn-ghost">
                                Cancel
                              </button>
                            </span>
                            {reset.error && <span className="max-w-xs whitespace-normal text-left text-xs text-red-300">{reset.error}</span>}
                          </form>
                        ) : (
                          <span className="inline-flex gap-2">
                            <button type="button" onClick={() => setReset({ id: row.id, password: "", error: null })} className="btn-ghost">
                              Reset password
                            </button>
                            {!isMe && (
                              <>
                                <button type="button" disabled={busy} onClick={() => act(() => updateUser(row.id, { role: other }))} className="btn-ghost">
                                  Make {ROLE_LABEL[other]}
                                </button>
                                <button type="button" disabled={busy} onClick={() => act(() => updateUser(row.id, { is_active: !row.is_active }))} className="btn-ghost">
                                  {row.is_active ? "Deactivate" : "Activate"}
                                </button>
                              </>
                            )}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-white/40">
          Users are never deleted, so names on old entries stay. Deactivating or resetting a password signs that person out at once.
        </p>
      </Reveal>
    </>
  );
}

function Field({ label, error, children }) {
  return (
    <label className="block text-sm text-white/70">
      {label}
      {children}
      {error && <span className="mt-1 block text-xs text-red-300">{error}</span>}
    </label>
  );
}
