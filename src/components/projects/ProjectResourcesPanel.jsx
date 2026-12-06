import { useCallback, useEffect, useState } from "react";
import {
  Copy,
  Download,
  ExternalLink,
  GitBranch,
  History,
  KeyRound,
  LoaderCircle,
  Lock,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { showToast } from "../common/Toast";
import { useAuth } from "../../hooks/useAuth";
import { getErrorMessage, getFieldErrors } from "../../services/payrollService";
import {
  addCredential,
  deleteCredential,
  deleteDocument,
  downloadDocument,
  getCredentialLog,
  getProject,
  listCredentials,
  listDocuments,
  revealCredential,
  uploadDocuments,
} from "../../services/projectService";
import { CredentialFields, DocumentDrafts } from "./ResourceInputs";
import {
  checkCredential,
  credentialPayload,
  emptyCredential,
  formatBytes,
} from "./resourceRules";

/**
 * P9 — Resources on the project details (Admin + BD):
 *   Repositories  named GitHub links (edited with "Edit project")
 *   Documents     upload / download / delete
 *   Credentials   list (no secrets) + add; ADMIN ONLY: view (password again),
 *                 delete, access log. A viewed secret hides itself after 60s.
 */

const REVEAL_SECONDS = 60;

const LOG_LABEL = {
  added: "Added",
  viewed: "Viewed",
  view_denied: "Wrong password",
  deleted: "Deleted",
};

const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

function Block({ icon: Icon, title, hint, action, children }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Icon className="h-4 w-4 text-slate-400" aria-hidden="true" />
            {title}
          </h4>
          {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function SmallButton({ onClick, children, tone = "default", disabled, label, type = "button" }) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={[
        "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50",
        tone === "danger"
          ? "border-red-200 text-red-700 hover:bg-red-50"
          : tone === "primary"
            ? "border-cm-navy-950 bg-cm-navy-950 text-white hover:bg-cm-navy-800"
            : "border-slate-200 text-slate-700 hover:bg-slate-50",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

const Empty = ({ children }) => (
  <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-center text-xs text-slate-500">
    {children}
  </p>
);

// ---------------------------------------------------------------------------
// Revealed secret (auto-hides)
// ---------------------------------------------------------------------------

function SecretView({ secret, onHide }) {
  const [left, setLeft] = useState(REVEAL_SECONDS);

  useEffect(() => {
    const timer = setInterval(() => setLeft((value) => value - 1), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (left <= 0) onHide();
  }, [left, onHide]);

  const copy = async (text, what) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast.success(`${what} copied.`);
    } catch {
      showToast.error("Couldn't copy — select the text instead.");
    }
  };

  const rows = [
    ["Host / URL", secret.host],
    ["Username", secret.username],
    ["Password / secret", secret.password],
    ["Notes", secret.notes],
  ].filter(([, value]) => value);

  return (
    <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="text-xs font-semibold text-amber-800">
          Visible for {left}s · this view was logged
        </p>
        <button type="button" onClick={onHide} className="text-xs font-semibold text-amber-900 underline">
          Hide now
        </button>
      </div>
      <dl className="flex flex-col gap-1.5">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-start justify-between gap-3 rounded-md bg-white px-2.5 py-1.5">
            <div className="min-w-0">
              <dt className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}</dt>
              <dd className="break-all font-mono text-sm text-slate-900">{value}</dd>
            </div>
            <button
              type="button"
              onClick={() => copy(value, label)}
              aria-label={`Copy ${label}`}
              className="mt-1 shrink-0 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </dl>
    </div>
  );
}

// ---------------------------------------------------------------------------
// One credential row (admin: view with password, delete)
// ---------------------------------------------------------------------------

function CredentialRow({ projectUuid, credential, isAdmin, onDeleted, onLogChanged }) {
  const [mode, setMode] = useState("idle"); // idle | password | shown | confirmDelete
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [secret, setSecret] = useState(null);

  const hide = useCallback(() => {
    setSecret(null);
    setMode("idle");
  }, []);

  const reveal = async (event) => {
    event.preventDefault();
    if (!password) {
      setError("Enter your password.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const data = await revealCredential(projectUuid, credential.uuid, password);
      setSecret(data);
      setMode("shown");
    } catch (err) {
      setError(getFieldErrors(err)?.password || getErrorMessage(err, "Couldn't open the credential."));
    } finally {
      setPassword("");
      setBusy(false);
      onLogChanged();
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      const res = await deleteCredential(projectUuid, credential.uuid);
      showToast.success("Credential deleted.");
      onDeleted(res.data);
      onLogChanged();
    } catch (err) {
      showToast.error(getErrorMessage(err, "Couldn't delete the credential."));
      setBusy(false);
    }
  };

  return (
    <li className="rounded-lg border border-slate-200 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900">
            <span className="mr-2 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
              {credential.type}
            </span>
            {credential.label}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Added {formatDateTime(credential.addedAt)}
            {credential.addedBy ? ` by ${credential.addedBy}` : ""}
          </p>
        </div>

        {isAdmin && mode === "idle" && (
          <div className="flex gap-1.5">
            <SmallButton onClick={() => setMode("password")} label={`View ${credential.label}`}>
              <KeyRound className="h-3.5 w-3.5" /> View
            </SmallButton>
            <SmallButton tone="danger" onClick={() => setMode("confirmDelete")} label={`Delete ${credential.label}`}>
              <Trash2 className="h-3.5 w-3.5" />
            </SmallButton>
          </div>
        )}
        {!isAdmin && (
          <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
            <Lock className="h-3 w-3" /> Admins only
          </span>
        )}
      </div>

      {mode === "password" && (
        <form onSubmit={reveal} className="mt-2 flex flex-col gap-1.5">
          <label htmlFor={`reveal-${credential.uuid}`} className="text-xs font-semibold text-slate-600">
            Enter your password to view — this is logged
          </label>
          <div className="flex gap-2">
            <input
              id={`reveal-${credential.uuid}`}
              type="password"
              autoFocus
              value={password}
              autoComplete="current-password"
              onChange={(event) => {
                setPassword(event.target.value);
                if (error) setError("");
              }}
              className="h-9 min-w-0 flex-1 rounded-lg border border-cm-border px-3 text-sm focus:border-cm-focus focus:outline-none focus:ring-2 focus:ring-cm-focus/30"
            />
            <SmallButton type="submit" tone="primary" disabled={busy}>
              {busy ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : "View"}
            </SmallButton>
            <SmallButton onClick={() => { setMode("idle"); setPassword(""); setError(""); }} disabled={busy}>
              Cancel
            </SmallButton>
          </div>
          {error && <p className="text-xs font-medium text-cm-danger-600" role="alert">{error}</p>}
        </form>
      )}

      {mode === "confirmDelete" && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-red-50 px-3 py-2">
          <p className="text-xs font-medium text-red-800">Delete “{credential.label}” for good?</p>
          <div className="flex gap-1.5">
            <SmallButton tone="danger" onClick={remove} disabled={busy}>Delete</SmallButton>
            <SmallButton onClick={() => setMode("idle")} disabled={busy}>Cancel</SmallButton>
          </div>
        </div>
      )}

      {mode === "shown" && secret && <SecretView secret={secret} onHide={hide} />}
    </li>
  );
}

// ---------------------------------------------------------------------------
// Panel
// ---------------------------------------------------------------------------

export default function ProjectResourcesPanel({ projectUuid }) {
  const { role } = useAuth();
  // CEO has the same access as admin
  const isAdmin = role === "admin" || role === "ceo";

  const [state, setState] = useState("loading");
  const [repositories, setRepositories] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [vault, setVault] = useState(null);

  const [drafts, setDrafts] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [confirmDoc, setConfirmDoc] = useState(null);

  const [newCredential, setNewCredential] = useState(null);
  const [credentialError, setCredentialError] = useState("");
  const [savingCredential, setSavingCredential] = useState(false);

  const [log, setLog] = useState(null); // null = hidden
  const [logStale, setLogStale] = useState(false);

  const loadAll = useCallback(
    () =>
      Promise.all([getProject(projectUuid), listDocuments(projectUuid), listCredentials(projectUuid)]),
    [projectUuid],
  );

  useEffect(() => {
    let active = true;
    loadAll()
      .then(([project, docs, credentials]) => {
        if (!active) return;
        setRepositories(project.repositories ?? []);
        setDocuments(docs);
        setVault(credentials);
        setState("ready");
      })
      .catch(() => {
        if (active) setState("error");
      });
    return () => {
      active = false;
    };
  }, [loadAll]);

  const refreshLog = useCallback(async () => {
    try {
      setLog(await getCredentialLog(projectUuid));
      setLogStale(false);
    } catch (err) {
      showToast.error(getErrorMessage(err, "Couldn't load the access log."));
    }
  }, [projectUuid]);

  // An action changed the log: refresh it if it's open
  const onLogChanged = useCallback(() => {
    if (log) refreshLog();
    else setLogStale(true);
  }, [log, refreshLog]);

  const upload = async () => {
    setUploading(true);
    try {
      const res = await uploadDocuments(
        projectUuid,
        drafts.map((draft) => draft.file),
        drafts.map((draft) => draft.name.trim()),
      );
      setDocuments(res.data);
      setDrafts([]);
      showToast.success(res.message || "Uploaded.");
    } catch (err) {
      showToast.error(getErrorMessage(err, "Couldn't upload the documents."));
    } finally {
      setUploading(false);
    }
  };

  const download = async (doc) => {
    try {
      await downloadDocument(projectUuid, doc);
    } catch {
      showToast.error("Couldn't download the file.");
    }
  };

  const removeDoc = async (doc) => {
    try {
      const res = await deleteDocument(projectUuid, doc.uuid);
      setDocuments(res.data);
      setConfirmDoc(null);
      showToast.success("Document deleted.");
    } catch (err) {
      showToast.error(getErrorMessage(err, "Couldn't delete the document."));
    }
  };

  const saveCredential = async () => {
    const problem = checkCredential(newCredential);
    if (problem) {
      setCredentialError(problem);
      return;
    }
    setSavingCredential(true);
    setCredentialError("");
    try {
      const res = await addCredential(projectUuid, credentialPayload(newCredential));
      setVault(res.data);
      setNewCredential(null);
      showToast.success("Credential saved (encrypted).");
      onLogChanged();
    } catch (err) {
      const fields = getFieldErrors(err);
      setCredentialError(
        (fields && Object.values(fields)[0]) || getErrorMessage(err, "Couldn't save the credential."),
      );
    } finally {
      setSavingCredential(false);
    }
  };

  if (state === "loading") {
    return (
      <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
        <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
        Loading resources…
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
        Couldn't load this project's resources. Close and reopen the details to try again.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* REPOSITORIES */}
      <Block icon={GitBranch} title="Repositories" hint="Change them with “Edit project”.">
        {repositories.length === 0 ? (
          <Empty>No repositories yet.</Empty>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {repositories.map((repo) => (
              <li key={repo.uuid} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2">
                <span className="truncate text-sm font-semibold text-slate-900">{repo.name}</span>
                <a
                  href={repo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-w-0 items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
                >
                  <span className="truncate">{repo.url.replace(/^https:\/\//, "")}</span>
                  <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        )}
      </Block>

      {/* DOCUMENTS */}
      <Block icon={Download} title="Documents" hint="Project files for the team. Downloads keep the original file name.">
        {documents.length === 0 ? (
          <Empty>No documents yet.</Empty>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {documents.map((doc) => (
              <li key={doc.uuid} className="rounded-lg border border-slate-200 px-3 py-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{doc.name}</p>
                    <p className="truncate text-[11px] text-slate-500">
                      {doc.fileName} · {formatBytes(doc.sizeBytes)} · {formatDateTime(doc.uploadedAt)}
                      {doc.uploadedBy ? ` · ${doc.uploadedBy}` : ""}
                    </p>
                  </div>
                  <div className="flex gap-1.5">
                    <SmallButton onClick={() => download(doc)} label={`Download ${doc.name}`}>
                      <Download className="h-3.5 w-3.5" /> Download
                    </SmallButton>
                    <SmallButton tone="danger" onClick={() => setConfirmDoc(doc.uuid)} label={`Delete ${doc.name}`}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </SmallButton>
                  </div>
                </div>
                {confirmDoc === doc.uuid && (
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-red-50 px-3 py-2">
                    <p className="text-xs font-medium text-red-800">Delete “{doc.name}” for good?</p>
                    <div className="flex gap-1.5">
                      <SmallButton tone="danger" onClick={() => removeDoc(doc)}>Delete</SmallButton>
                      <SmallButton onClick={() => setConfirmDoc(null)}>Cancel</SmallButton>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-3 border-t border-slate-100 pt-3">
          <DocumentDrafts drafts={drafts} onChange={setDrafts} disabled={uploading} />
          {drafts.length > 0 && (
            <div className="mt-2 flex justify-end gap-2">
              <SmallButton onClick={() => setDrafts([])} disabled={uploading}>Clear</SmallButton>
              <SmallButton tone="primary" onClick={upload} disabled={uploading}>
                {uploading ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                Upload {drafts.length} file{drafts.length === 1 ? "" : "s"}
              </SmallButton>
            </div>
          )}
        </div>
      </Block>

      {/* CREDENTIALS */}
      <Block
        icon={ShieldCheck}
        title="Credentials"
        hint={
          isAdmin
            ? "Saved encrypted. Viewing needs your password and is logged."
            : "Saved encrypted. Only admins can view them."
        }
        action={
          vault?.enabled && !newCredential ? (
            <SmallButton onClick={() => { setNewCredential(emptyCredential()); setCredentialError(""); }}>
              <Plus className="h-3.5 w-3.5" /> Add credential
            </SmallButton>
          ) : null
        }
      >
        {!vault?.enabled && (
          <p className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            {vault?.problem || "The credentials vault isn't switched on for this server."}
          </p>
        )}

        {newCredential && (
          <div className="mb-3 rounded-lg border border-slate-200 bg-slate-50/60 p-3">
            <CredentialFields
              idPrefix="add-credential"
              value={newCredential}
              onChange={(next) => {
                setNewCredential(next);
                if (credentialError) setCredentialError("");
              }}
              types={vault?.types ?? []}
              disabled={savingCredential}
            />
            {credentialError && (
              <p className="mt-2 text-xs font-medium text-cm-danger-600" role="alert">{credentialError}</p>
            )}
            <div className="mt-3 flex justify-end gap-2">
              <SmallButton onClick={() => setNewCredential(null)} disabled={savingCredential}>Cancel</SmallButton>
              <SmallButton tone="primary" onClick={saveCredential} disabled={savingCredential}>
                {savingCredential ? <LoaderCircle className="h-3.5 w-3.5 animate-spin" /> : null}
                Save credential
              </SmallButton>
            </div>
          </div>
        )}

        {vault?.credentials.length === 0 ? (
          <Empty>No credentials yet.</Empty>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {vault.credentials.map((credential) => (
              <CredentialRow
                key={credential.uuid}
                projectUuid={projectUuid}
                credential={credential}
                isAdmin={isAdmin}
                onDeleted={setVault}
                onLogChanged={onLogChanged}
              />
            ))}
          </ul>
        )}

        {isAdmin && (
          <div className="mt-3 border-t border-slate-100 pt-3">
            {log === null ? (
              <SmallButton onClick={refreshLog}>
                <History className="h-3.5 w-3.5" /> Show access log
              </SmallButton>
            ) : (
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-700">Access log (latest 100)</p>
                  <div className="flex gap-1.5">
                    {logStale && <SmallButton onClick={refreshLog}>Refresh</SmallButton>}
                    <SmallButton onClick={() => setLog(null)}>Hide</SmallButton>
                  </div>
                </div>
                {log.length === 0 ? (
                  <Empty>Nothing logged yet.</Empty>
                ) : (
                  <div className="max-h-64 overflow-auto rounded-lg border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="sticky top-0 bg-slate-50 text-slate-500">
                        <tr>
                          <th className="px-3 py-2 font-semibold">When</th>
                          <th className="px-3 py-2 font-semibold">Who</th>
                          <th className="px-3 py-2 font-semibold">What</th>
                          <th className="px-3 py-2 font-semibold">Credential</th>
                        </tr>
                      </thead>
                      <tbody>
                        {log.map((entry, index) => (
                          <tr key={`${entry.at}-${index}`} className="border-t border-slate-100">
                            <td className="whitespace-nowrap px-3 py-1.5 text-slate-600">{formatDateTime(entry.at)}</td>
                            <td className="px-3 py-1.5 text-slate-900">{entry.user}</td>
                            <td className={["px-3 py-1.5 font-semibold", entry.action === "view_denied" ? "text-red-600" : "text-slate-700"].join(" ")}>
                              {LOG_LABEL[entry.action] || entry.action}
                            </td>
                            <td className="px-3 py-1.5 text-slate-700">{entry.credential}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Block>
    </div>
  );
}
