import { useEffect, useState } from "react";
import { CheckCircle2, Circle, LoaderCircle } from "lucide-react";
import { getClientProjectSteps } from "../../services/clientProjectService";

/**
 * P10 — the client's own status steps for a project (read-only).
 * Shows nothing if the project has no client steps, so older projects look
 * exactly as before.
 */
export default function ProjectSteps({ projectUuid }) {
  const [steps, setSteps] = useState(null);
  const [state, setState] = useState("loading"); // loading | ready | error

  useEffect(() => {
    let active = true;
    getClientProjectSteps(projectUuid)
      .then((data) => {
        if (!active) return;
        setSteps(data.client);
        setState("ready");
      })
      .catch(() => {
        if (active) setState("error");
      });
    return () => {
      active = false;
    };
  }, [projectUuid]);

  if (state === "loading") {
    return (
      <p className="mt-5 flex items-center gap-2 text-xs text-cm-text-muted">
        <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        Loading project steps…
      </p>
    );
  }

  if (state === "error" || !steps?.total) return null;

  return (
    <section className="mt-5 rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-cm-navy-950">Project steps</p>
          <p className="mt-1 text-xs text-cm-text-muted">
            Now: <span className="font-semibold text-slate-800">{steps.current}</span>
          </p>
        </div>
        <span className="text-xs font-semibold text-cm-text-muted">
          {steps.done} of {steps.total} done
        </span>
      </div>

      <ol className="mt-3 flex flex-col gap-1.5">
        {steps.items.map((item) => (
          <li key={item.uuid}>
            <div className="flex items-center gap-2 text-sm">
              {item.isDone ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-label="Done" />
              ) : (
                <Circle className="h-4 w-4 shrink-0 text-slate-300" aria-label="Not done yet" />
              )}
              <span className={item.isDone ? "text-slate-500" : "font-medium text-slate-900"}>
                {item.name}
              </span>
            </div>
            {item.children.length > 0 && (
              <ul className="ml-6 mt-1 flex flex-col gap-1">
                {item.children.map((child) => (
                  <li key={child.uuid} className="flex items-center gap-2 text-[13px]">
                    {child.isDone ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-label="Done" />
                    ) : (
                      <Circle className="h-3.5 w-3.5 shrink-0 text-slate-300" aria-label="Not done yet" />
                    )}
                    <span className={child.isDone ? "text-slate-500" : "text-slate-800"}>{child.name}</span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
