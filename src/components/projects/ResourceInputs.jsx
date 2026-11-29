import { useId, useRef, useState } from "react";
import { Eye, EyeOff, FileText, Paperclip, Trash2 } from "lucide-react";
import {
  DOCUMENT_EXTENSIONS,
  DOCUMENT_TYPES_LABEL,
  MAX_DOCUMENTS_PER_UPLOAD,
  checkDocumentFile,
  formatBytes,
  nameWithoutExtension,
  newResourceKey,
} from "./resourceRules";

/**
 * P9 — inputs shared by the project form (create) and the details panel:
 *   DocumentDrafts   pick files, give each a name, remove before saving
 *   CredentialFields type / name / host / username / password / notes
 */

const inputClass =
  "h-9 w-full min-w-0 rounded-lg border border-cm-border bg-white px-3 text-sm text-cm-text focus:border-cm-focus focus:outline-none focus:ring-2 focus:ring-cm-focus/30";

const stopEnter = (event) => {
  // Enter must not submit a surrounding form
  if (event.key === "Enter" && event.target.tagName !== "TEXTAREA") event.preventDefault();
};

// ---------------------------------------------------------------------------
// Documents: drafts = [{ key, file, name }]
// ---------------------------------------------------------------------------

export function DocumentDrafts({ drafts, onChange, disabled }) {
  const inputRef = useRef(null);
  const inputId = useId();
  const [error, setError] = useState("");

  const pick = (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;

    const problem = files.map(checkDocumentFile).find(Boolean);
    if (problem) {
      setError(problem);
      return;
    }
    if (drafts.length + files.length > MAX_DOCUMENTS_PER_UPLOAD) {
      setError(`At most ${MAX_DOCUMENTS_PER_UPLOAD} files at a time.`);
      return;
    }

    setError("");
    onChange([
      ...drafts,
      ...files.map((file) => ({
        key: newResourceKey(),
        file,
        name: nameWithoutExtension(file.name).slice(0, 150),
      })),
    ]);
  };

  return (
    <div className="flex flex-col gap-2">
      {drafts.map((draft, index) => (
        <div
          key={draft.key}
          className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-2"
        >
          <FileText className="ml-1 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <input
              value={draft.name}
              maxLength={150}
              placeholder="Document name"
              aria-label={`Name for ${draft.file.name}`}
              onKeyDown={stopEnter}
              onChange={(event) =>
                onChange(
                  drafts.map((item, i) => (i === index ? { ...item, name: event.target.value } : item)),
                )
              }
              className={inputClass}
              disabled={disabled}
            />
            <p className="mt-1 truncate px-1 text-[11px] text-slate-500">
              {draft.file.name} · {formatBytes(draft.file.size)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChange(drafts.filter((_, i) => i !== index))}
            aria-label={`Remove ${draft.file.name}`}
            disabled={disabled}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ))}

      <div className="flex flex-wrap items-center gap-3">
        <label
          htmlFor={inputId}
          className={[
            "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50",
            disabled || drafts.length >= MAX_DOCUMENTS_PER_UPLOAD ? "pointer-events-none opacity-50" : "",
          ].join(" ")}
        >
          <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
          Choose files
        </label>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          multiple
          accept={DOCUMENT_EXTENSIONS.join(",")}
          className="sr-only"
          onChange={pick}
          disabled={disabled}
        />
        <span className="text-[11px] text-slate-500">{DOCUMENT_TYPES_LABEL}</span>
      </div>

      {error && (
        <p className="text-xs font-medium text-cm-danger-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Credential: value = { type, label, host, username, password, notes }
// ---------------------------------------------------------------------------

export function CredentialFields({ value, onChange, types, idPrefix, disabled }) {
  const listId = useId();
  const [showPassword, setShowPassword] = useState(false);
  const set = (key) => (event) => onChange({ ...value, [key]: event.target.value });
  const id = (key) => `${idPrefix}-${key}`;

  const Field = ({ name, label, children, wide }) => (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <label htmlFor={id(name)} className="mb-1 block text-xs font-semibold text-slate-600">
        {label}
      </label>
      {children}
    </div>
  );

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <datalist id={listId}>
        {types.map((type) => (
          <option key={type} value={type} />
        ))}
      </datalist>

      {Field({
        name: "type",
        label: "Type *",
        children: (
          <input
            id={id("type")}
            value={value.type}
            list={listId}
            maxLength={50}
            placeholder="Pick or type, e.g. Database"
            onChange={set("type")}
            onKeyDown={stopEnter}
            className={inputClass}
            disabled={disabled}
          />
        ),
      })}

      {Field({
        name: "label",
        label: "Name *",
        children: (
          <input
            id={id("label")}
            value={value.label}
            maxLength={150}
            placeholder="e.g. Production database"
            onChange={set("label")}
            onKeyDown={stopEnter}
            className={inputClass}
            disabled={disabled}
          />
        ),
      })}

      {Field({
        name: "host",
        label: "Host / URL",
        wide: true,
        children: (
          <input
            id={id("host")}
            value={value.host}
            maxLength={500}
            placeholder="e.g. db.example.com:5432 or https://panel.example.com"
            onChange={set("host")}
            onKeyDown={stopEnter}
            className={inputClass}
            autoComplete="off"
            disabled={disabled}
          />
        ),
      })}

      {Field({
        name: "username",
        label: "Username",
        children: (
          <input
            id={id("username")}
            value={value.username}
            maxLength={255}
            onChange={set("username")}
            onKeyDown={stopEnter}
            className={inputClass}
            autoComplete="off"
            disabled={disabled}
          />
        ),
      })}

      {Field({
        name: "password",
        label: "Password / secret",
        children: (
          <div className="relative">
            <input
              id={id("password")}
              type={showPassword ? "text" : "password"}
              value={value.password}
              maxLength={1000}
              onChange={set("password")}
              onKeyDown={stopEnter}
              className={`${inputClass} pr-10`}
              autoComplete="new-password"
              disabled={disabled}
            />
            <button
              type="button"
              onClick={() => setShowPassword((shown) => !shown)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-1 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 hover:text-slate-700"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        ),
      })}

      {Field({
        name: "notes",
        label: "Notes",
        wide: true,
        children: (
          <textarea
            id={id("notes")}
            value={value.notes}
            maxLength={2000}
            rows={2}
            placeholder="Anything else needed to use it (port, database name, 2FA owner…)"
            onChange={set("notes")}
            className="w-full min-w-0 rounded-lg border border-cm-border bg-white px-3 py-2 text-sm text-cm-text focus:border-cm-focus focus:outline-none focus:ring-2 focus:ring-cm-focus/30"
            disabled={disabled}
          />
        ),
      })}
    </div>
  );
}
