import { GitBranch, Plus, Trash2 } from "lucide-react";
import { MAX_REPOSITORIES, newRepoKey } from "./repositoryLists";

/**
 * P9 — GitHub repositories in the project form: one row per repository
 * (name + link), "+ Add repository" for more.
 *   rows = [{ key, name, url }]
 */

const inputClass =
  "h-9 w-full min-w-0 rounded-lg border border-cm-border bg-white px-3 text-sm text-cm-text focus:border-cm-focus focus:outline-none focus:ring-2 focus:ring-cm-focus/30";

export default function RepositoryListEditor({ rows, onChange }) {
  const update = (index, patch) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  const stopEnter = (event) => {
    // Enter must not submit the whole project form
    if (event.key === "Enter") event.preventDefault();
  };

  return (
    <div className="flex flex-col gap-2">
      {rows.length === 0 && (
        <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-center text-sm text-slate-500">
          No repositories yet.
        </p>
      )}

      {rows.map((row, index) => (
        <div
          key={row.key}
          className="grid grid-cols-[1fr_auto] gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto]"
        >
          <input
            value={row.name}
            maxLength={100}
            placeholder="Name, e.g. Frontend"
            aria-label={`Repository ${index + 1} name`}
            onChange={(event) => update(index, { name: event.target.value })}
            onKeyDown={stopEnter}
            className={inputClass}
          />
          <button
            type="button"
            onClick={() => onChange(rows.filter((_, i) => i !== index))}
            aria-label={`Remove repository ${index + 1}`}
            title="Remove"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600 sm:order-last"
          >
            <Trash2 className="h-4 w-4" />
          </button>
          <div className="relative col-span-2 sm:col-span-1">
            <GitBranch
              className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              value={row.url}
              type="url"
              maxLength={500}
              placeholder="https://github.com/company/project"
              aria-label={`Repository ${index + 1} GitHub link`}
              onChange={(event) => update(index, { url: event.target.value })}
              onKeyDown={stopEnter}
              className={`${inputClass} pl-8`}
            />
          </div>
        </div>
      ))}

      {rows.length < MAX_REPOSITORIES && (
        <button
          type="button"
          onClick={() => onChange([...rows, { key: newRepoKey(), name: "", url: "" }])}
          className="inline-flex w-fit items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900"
        >
          <Plus className="h-3.5 w-3.5" />
          Add repository
        </button>
      )}
    </div>
  );
}
