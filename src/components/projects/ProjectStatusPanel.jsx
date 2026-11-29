import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Circle, LoaderCircle } from "lucide-react";
import { showToast } from "../common/Toast";
import { getErrorMessage } from "../../services/payrollService";
import { getProject, setStatusDone } from "../../services/projectService";

/**
 * Client & internal statuses on the project details panel (P8).
 * Tick a status to mark it done. A main status with sub-statuses ticks
 * all of them; it shows as done once every sub-status is done.
 *
 *   onProgressChange({ progress, clientProgress }) — after every tick, so
 *   the panel header and the list can show the new %.
 *
 * P9: kinds / loadStatuses / toggleStatus let the project lead's page show
 * only the internal list through the lead endpoints.
 */

const BLOCKS = [
  {
    kind: "client",
    title: "Client statuses",
    hint: "What the client sees. Its % is the progress shown to the client.",
  },
  {
    kind: "internal",
    title: "Internal statuses",
    hint: "The team's own steps. Its % is the project progress.",
  },
];

function ProgressLine({ percent }) {
  const value = Math.max(0, Math.min(100, Number(percent) || 0));
  return (
    <div className="flex items-center gap-3">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
        <div
          className="h-full rounded-full bg-blue-600 transition-all"
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="w-10 text-right text-xs font-bold text-slate-700">{value}%</span>
    </div>
  );
}

function CheckRow({ label, done, busy, disabled, onToggle, small }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={done}
      aria-label={`${label}: ${done ? "done" : "not done"}`}
      disabled={disabled}
      onClick={onToggle}
      className={[
        "flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition hover:bg-slate-100 disabled:cursor-not-allowed",
        small ? "text-[13px]" : "text-sm font-semibold",
      ].join(" ")}
    >
      {busy ? (
        <LoaderCircle className="h-4 w-4 shrink-0 animate-spin text-slate-400" aria-hidden="true" />
      ) : done ? (
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
      ) : (
        <Circle className="h-4 w-4 shrink-0 text-slate-300" aria-hidden="true" />
      )}
      <span className={done ? "text-slate-500 line-through decoration-slate-300" : "text-slate-900"}>
        {label}
      </span>
    </button>
  );
}

const defaultLoad = async (projectUuid) => (await getProject(projectUuid)).statuses;

export default function ProjectStatusPanel({
  projectUuid,
  projectStatus,
  onProgressChange,
  kinds = ["client", "internal"],
  loadStatuses = defaultLoad,
  toggleStatus = setStatusDone,
}) {
  const [statuses, setStatuses] = useState(null);
  const [state, setState] = useState("loading"); // loading | ready | error
  const [busyUuid, setBusyUuid] = useState(null);

  const load = useCallback(async () => {
    try {
      setStatuses(await loadStatuses(projectUuid));
      setState("ready");
    } catch {
      setState("error");
    }
  }, [projectUuid, loadStatuses]);

  useEffect(() => {
    let active = true;
    loadStatuses(projectUuid)
      .then((fresh) => {
        if (!active) return;
        setStatuses(fresh);
        setState("ready");
      })
      .catch(() => {
        if (active) setState("error");
      });
    return () => {
      active = false;
    };
  }, [projectUuid, loadStatuses]);

  const toggle = async (statusUuid, nextDone) => {
    setBusyUuid(statusUuid);
    try {
      const res = await toggleStatus(projectUuid, statusUuid, nextDone);
      const fresh = res.data;
      setStatuses(fresh);

      // Same rule as the server: internal list → progress (Completed = 100%)
      const change = {
        progress: fresh.internal?.total
          ? projectStatus === "Completed"
            ? 100
            : fresh.internal.percent
          : undefined,
      };
      if (fresh.client) {
        change.clientProgress = fresh.client.total ? fresh.client.percent : null;
      }
      onProgressChange?.(change);
    } catch (error) {
      showToast.error(getErrorMessage(error, "Couldn't update the status."));
    } finally {
      setBusyUuid(null);
    }
  };

  if (state === "loading") {
    return (
      <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
        <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
        Loading statuses…
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
        Couldn't load the statuses.
        <button
          type="button"
          onClick={() => {
            setState("loading");
            load();
          }}
          className="font-semibold underline"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div
      className={[
        "grid grid-cols-1 gap-3",
        kinds.length > 1 ? "lg:grid-cols-2" : "",
      ].join(" ")}
    >
      {BLOCKS.filter(({ kind }) => kinds.includes(kind)).map(({ kind, title, hint }) => {
        const block = statuses[kind];

        return (
          <section key={kind} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="mb-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-slate-900">{title}</h4>
                {block.total > 0 && (
                  <span className="text-xs font-semibold text-slate-500">
                    {block.done} of {block.total} done
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-500">{hint}</p>
            </div>

            {block.total === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-center text-xs text-slate-500">
                No {kind} statuses yet. Add them with “Edit project”.
              </p>
            ) : (
              <>
                <ProgressLine percent={block.percent} />
                <p className="mt-2 text-xs text-slate-500">
                  Now: <span className="font-semibold text-slate-800">{block.current}</span>
                </p>

                <ol className="mt-3 flex flex-col gap-1">
                  {block.items.map((item) => (
                    <li key={item.uuid}>
                      <CheckRow
                        label={item.name}
                        done={item.isDone}
                        busy={busyUuid === item.uuid}
                        disabled={Boolean(busyUuid)}
                        onToggle={() => toggle(item.uuid, !item.isDone)}
                      />
                      {item.children.length > 0 && (
                        <ul className="ml-6 flex flex-col">
                          {item.children.map((child) => (
                            <li key={child.uuid}>
                              <CheckRow
                                small
                                label={child.name}
                                done={child.isDone}
                                busy={busyUuid === child.uuid}
                                disabled={Boolean(busyUuid)}
                                onToggle={() => toggle(child.uuid, !child.isDone)}
                              />
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  ))}
                </ol>
              </>
            )}
          </section>
        );
      })}
    </div>
  );
}
