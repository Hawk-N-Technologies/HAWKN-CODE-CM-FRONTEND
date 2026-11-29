import { useId, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  CornerDownRight,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { MAX_MAIN_STATUSES, MAX_SUB_STATUSES, clean, newKey } from "./statusLists";

/**
 * One status list (client or internal) in the project setup form (P8).
 *
 *   value       = [{ key, uuid?, name, isDone?, children: [{ key, uuid?, name, isDone? }] }]
 *   onChange    = (nextValue) => void
 *   suggestions = names for the "pick or type" box
 *
 * Statuses are ticked done on the project details panel, not here; this
 * editor only shows a ✓ for ones already done (and keeps them done).
 */

const move = (items, from, to) => {
  if (to < 0 || to >= items.length) return items;
  const next = [...items];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
};

function IconButton({ label, onClick, disabled, children, tone = "default" }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={[
        "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition disabled:cursor-not-allowed disabled:opacity-30",
        tone === "danger"
          ? "text-slate-400 hover:bg-red-50 hover:text-red-600"
          : "text-slate-400 hover:bg-slate-100 hover:text-slate-700",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

function NameInput({ value, onChange, label, isDone }) {
  return (
    <div className="relative min-w-0 flex-1">
      <input
        value={value}
        maxLength={100}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          // Enter must not submit the whole project form
          if (event.key === "Enter") event.preventDefault();
        }}
        aria-label={label}
        className={[
          "h-9 w-full rounded-lg border border-cm-border bg-white pl-3 text-sm text-cm-text focus:border-cm-focus focus:outline-none focus:ring-2 focus:ring-cm-focus/30",
          isDone ? "pr-9" : "pr-3",
        ].join(" ")}
      />
      {isDone && (
        <CheckCircle2
          className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600"
          aria-label="Done"
        />
      )}
    </div>
  );
}

// Small inline "type + add" box (used for main and sub statuses)
function AddBox({ placeholder, ariaLabel, suggestionsId, onAdd, onCancel, autoFocus, buttonLabel }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  const submit = () => {
    const result = onAdd(clean(text));
    if (result) {
      setError(result);
      return;
    }
    setText("");
    setError("");
  };

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <input
          autoFocus={autoFocus}
          value={text}
          list={suggestionsId}
          maxLength={100}
          placeholder={placeholder}
          aria-label={ariaLabel || placeholder}
          onChange={(event) => {
            setText(event.target.value);
            if (error) setError("");
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              submit();
            }
            if (event.key === "Escape" && onCancel) {
              event.stopPropagation();
              onCancel();
            }
          }}
          className="h-9 min-w-0 flex-1 rounded-lg border border-cm-border bg-white px-3 text-sm focus:border-cm-focus focus:outline-none focus:ring-2 focus:ring-cm-focus/30"
        />
        <button
          type="button"
          onClick={submit}
          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg bg-cm-navy-950 px-3 text-xs font-semibold text-white transition hover:bg-cm-navy-800"
        >
          <Plus className="h-3.5 w-3.5" />
          {buttonLabel}
        </button>
        {onCancel && (
          <IconButton label="Cancel" onClick={onCancel}>
            <X className="h-4 w-4" />
          </IconButton>
        )}
      </div>
      {error && (
        <p className="text-xs font-medium text-cm-danger-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default function StatusListEditor({ label, value, onChange, suggestions = [] }) {
  const listId = useId();
  const [subFor, setSubFor] = useState(null); // key of the main status getting a sub-status

  const usedNames = new Set(value.map((item) => clean(item.name).toLowerCase()));
  const freeSuggestions = suggestions.filter((name) => !usedNames.has(name.toLowerCase()));

  const updateMain = (index, patch) =>
    onChange(value.map((item, i) => (i === index ? { ...item, ...patch } : item)));

  const addMain = (name) => {
    if (name.length < 2) return "At least 2 characters";
    if (usedNames.has(name.toLowerCase())) return `"${name}" is already in the list`;
    if (value.length >= MAX_MAIN_STATUSES) return `At most ${MAX_MAIN_STATUSES} statuses`;
    onChange([...value, { key: newKey(), name, isDone: false, children: [] }]);
    return "";
  };

  const addSub = (index, name) => {
    const main = value[index];
    if (name.length < 2) return "At least 2 characters";
    if (main.children.some((child) => clean(child.name).toLowerCase() === name.toLowerCase())) {
      return `"${name}" is already under "${clean(main.name)}"`;
    }
    if (main.children.length >= MAX_SUB_STATUSES) return `At most ${MAX_SUB_STATUSES} sub-statuses`;
    updateMain(index, {
      children: [...main.children, { key: newKey(), name, isDone: false }],
    });
    return "";
  };

  return (
    <div className="flex flex-col gap-3">
      <datalist id={listId}>
        {freeSuggestions.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>

      {value.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center text-sm text-slate-500">
          No statuses yet. Pick or type the steps that apply to this project.
        </p>
      ) : (
        <ol className="flex flex-col gap-2">
          {value.map((item, index) => (
            <li key={item.key} className="rounded-xl border border-slate-200 bg-slate-50/60 p-2">
              <div className="flex items-center gap-1.5">
                <span className="w-6 shrink-0 text-center text-xs font-bold text-slate-400">
                  {index + 1}
                </span>
                <NameInput
                  value={item.name}
                  isDone={item.children.length ? item.children.every((c) => c.isDone) : item.isDone}
                  label={`${label} status ${index + 1} name`}
                  onChange={(name) => updateMain(index, { name })}
                />
                <IconButton
                  label="Move up"
                  disabled={index === 0}
                  onClick={() => onChange(move(value, index, index - 1))}
                >
                  <ArrowUp className="h-4 w-4" />
                </IconButton>
                <IconButton
                  label="Move down"
                  disabled={index === value.length - 1}
                  onClick={() => onChange(move(value, index, index + 1))}
                >
                  <ArrowDown className="h-4 w-4" />
                </IconButton>
                <IconButton
                  label={`Remove ${clean(item.name) || "status"}`}
                  tone="danger"
                  onClick={() => onChange(value.filter((_, i) => i !== index))}
                >
                  <Trash2 className="h-4 w-4" />
                </IconButton>
              </div>

              {item.children.length > 0 && (
                <ul className="mt-2 flex flex-col gap-1.5 pl-7">
                  {item.children.map((child, childIndex) => (
                    <li key={child.key} className="flex items-center gap-1.5">
                      <CornerDownRight className="h-4 w-4 shrink-0 text-slate-300" aria-hidden="true" />
                      <NameInput
                        value={child.name}
                        isDone={child.isDone}
                        label={`Sub-status ${childIndex + 1} of ${clean(item.name)}`}
                        onChange={(name) =>
                          updateMain(index, {
                            children: item.children.map((c, i) =>
                              i === childIndex ? { ...c, name } : c,
                            ),
                          })
                        }
                      />
                      <IconButton
                        label="Move up"
                        disabled={childIndex === 0}
                        onClick={() =>
                          updateMain(index, { children: move(item.children, childIndex, childIndex - 1) })
                        }
                      >
                        <ArrowUp className="h-4 w-4" />
                      </IconButton>
                      <IconButton
                        label="Move down"
                        disabled={childIndex === item.children.length - 1}
                        onClick={() =>
                          updateMain(index, { children: move(item.children, childIndex, childIndex + 1) })
                        }
                      >
                        <ArrowDown className="h-4 w-4" />
                      </IconButton>
                      <IconButton
                        label={`Remove ${clean(child.name) || "sub-status"}`}
                        tone="danger"
                        onClick={() =>
                          updateMain(index, {
                            children: item.children.filter((_, i) => i !== childIndex),
                          })
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </IconButton>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-2 pl-7">
                {subFor === item.key ? (
                  <AddBox
                    autoFocus
                    placeholder={`Sub-status under ${clean(item.name) || "this status"}`}
                    buttonLabel="Add"
                    onAdd={(name) => addSub(index, name)}
                    onCancel={() => setSubFor(null)}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setSubFor(item.key)}
                    disabled={item.children.length >= MAX_SUB_STATUSES}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900 disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add sub-status
                  </button>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}

      {value.length < MAX_MAIN_STATUSES && (
        <AddBox
          placeholder="Pick or type a status…"
          ariaLabel={`Add ${label.toLowerCase()} status`}
          suggestionsId={listId}
          buttonLabel="Add status"
          onAdd={addMain}
        />
      )}
    </div>
  );
}
