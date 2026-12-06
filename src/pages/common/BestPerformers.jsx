import { useCallback, useEffect, useMemo, useState } from "react";
import { LoaderCircle, Trash2, Trophy } from "lucide-react";
import PageHeader from "../../components/layout/PageHeader";
import Loader from "../../components/common/Loader";
import ErrorState from "../../components/common/ErrorState";
import { showToast } from "../../components/common/Toast";
import { useAuth } from "../../hooks/useAuth";
import { getErrorMessage, getFieldErrors } from "../../services/payrollService";
import {
  getBestPerformerCandidates,
  getBestPerformers,
  removeBestPerformer,
  setBestPerformer,
} from "../../services/bestPerformerService";

/**
 * P10 — Best performer of the month.
 *   Everyone on staff: the list of awards, newest month first.
 *   Admin: choose the best performer for a month (this month or earlier),
 *   change it, or remove it. One per month.
 */

// "2026-11" for this month, India time
const thisMonth = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 7);

const initials = (name) =>
  String(name)
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

function Avatar({ employee, size = "h-10 w-10" }) {
  return employee.photoUrl ? (
    <img src={employee.photoUrl} alt="" className={`${size} shrink-0 rounded-full object-cover`} />
  ) : (
    <span className={`${size} flex shrink-0 items-center justify-center rounded-full bg-cm-navy-950 text-xs font-bold text-white`}>
      {initials(employee.name)}
    </span>
  );
}

const fieldClass =
  "h-10 w-full min-w-0 rounded-lg border border-cm-border bg-white px-3 text-sm text-cm-text focus:border-cm-focus focus:outline-none focus:ring-2 focus:ring-cm-focus/30";

function ChooseForm({ onSaved, awards }) {
  const [candidates, setCandidates] = useState([]);
  const [loadError, setLoadError] = useState("");
  const [employeeUuid, setEmployeeUuid] = useState("");
  const [month, setMonth] = useState(thisMonth());
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    getBestPerformerCandidates()
      .then((list) => {
        if (active) setCandidates(list);
      })
      .catch((err) => {
        if (active) setLoadError(getErrorMessage(err, "Couldn't load employees."));
      });
    return () => {
      active = false;
    };
  }, []);

  const existing = awards.find((award) => award.month === month);

  const submit = async (event) => {
    event.preventDefault();
    const next = {};
    if (!employeeUuid) next.employeeUuid = "Choose an employee";
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) next.month = "Choose a month";
    else if (month > thisMonth()) next.month = "You can't choose a future month";
    if (note.trim().length > 300) next.note = "At most 300 characters";
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    try {
      const res = await setBestPerformer({ employeeUuid, month, note: note.trim() });
      showToast.success(res.message || "Saved.");
      setEmployeeUuid("");
      setNote("");
      onSaved();
    } catch (err) {
      const fields = getFieldErrors(err);
      if (fields) setErrors(fields);
      showToast.error(getErrorMessage(err, "Couldn't save the best performer."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="text-base font-bold text-slate-900">Choose the best performer</h2>
      <p className="mt-1 text-xs text-slate-500">
        One per month. Choosing again for the same month replaces it. The winner gets a notification.
      </p>

      {loadError && (
        <p className="mt-3 text-sm text-cm-danger-600" role="alert">{loadError}</p>
      )}

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div>
          <label htmlFor="bp-employee" className="mb-1.5 block text-sm font-medium text-cm-text">
            Employee <span className="text-cm-danger-600">*</span>
          </label>
          <select
            id="bp-employee"
            value={employeeUuid}
            onChange={(event) => setEmployeeUuid(event.target.value)}
            className={fieldClass}
            aria-invalid={Boolean(errors.employeeUuid)}
          >
            <option value="">Select an employee…</option>
            {candidates.map((person) => (
              <option key={person.uuid} value={person.uuid}>
                {person.name}
                {person.role ? ` — ${person.role}` : ""}
              </option>
            ))}
          </select>
          {errors.employeeUuid && (
            <p className="mt-1 text-xs font-medium text-cm-danger-600" role="alert">{errors.employeeUuid}</p>
          )}
        </div>

        <div>
          <label htmlFor="bp-month" className="mb-1.5 block text-sm font-medium text-cm-text">
            Month <span className="text-cm-danger-600">*</span>
          </label>
          <input
            id="bp-month"
            type="month"
            value={month}
            max={thisMonth()}
            onChange={(event) => setMonth(event.target.value)}
            className={fieldClass}
            aria-invalid={Boolean(errors.month)}
          />
          {errors.month && (
            <p className="mt-1 text-xs font-medium text-cm-danger-600" role="alert">{errors.month}</p>
          )}
        </div>

        <div className="md:col-span-2">
          <label htmlFor="bp-note" className="mb-1.5 block text-sm font-medium text-cm-text">
            Why (optional)
          </label>
          <input
            id="bp-note"
            value={note}
            maxLength={300}
            placeholder="e.g. Delivered the client portal two weeks early"
            onChange={(event) => setNote(event.target.value)}
            className={fieldClass}
          />
          {errors.note && (
            <p className="mt-1 text-xs font-medium text-cm-danger-600" role="alert">{errors.note}</p>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">
          {existing
            ? `${existing.monthLabel} already has ${existing.employee.name} — saving replaces it.`
            : " "}
        </p>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-cm-navy-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-cm-navy-800 disabled:opacity-60"
        >
          {saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Trophy className="h-4 w-4" />}
          {existing ? "Replace" : "Save"}
        </button>
      </div>
    </form>
  );
}

export default function BestPerformers() {
  const { role } = useAuth();
  // CEO has the same access as admin
  const isAdmin = role === "admin" || role === "ceo";

  const [awards, setAwards] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmUuid, setConfirmUuid] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    getBestPerformers()
      .then((list) => {
        if (!active) return;
        setAwards(list);
        setError("");
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, "Couldn't load the best performers."));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  const remove = async (award) => {
    try {
      await removeBestPerformer(award.uuid);
      showToast.success(`Removed the award for ${award.monthLabel}.`);
      setConfirmUuid(null);
      reload();
    } catch (err) {
      showToast.error(getErrorMessage(err, "Couldn't remove the award."));
    }
  };

  const [latest, ...earlier] = useMemo(() => {
    const now = thisMonth();
    const upToNow = awards.filter((award) => award.month <= now);
    return upToNow.length ? upToNow : [null];
  }, [awards]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="RECOGNITION"
        title="Best Performers"
        description="The best performer of every month, chosen by the admin team."
        icon={Trophy}
      />

      {isAdmin && <ChooseForm awards={awards} onSaved={reload} />}

      {error ? (
        <ErrorState
          title="Couldn't load best performers"
          description={error}
          onRetry={() => {
            setIsLoading(true);
            reload();
          }}
        />
      ) : isLoading ? (
        <Loader label="Loading best performers..." />
      ) : !latest ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white py-12 text-center shadow-sm">
          <Trophy className="h-8 w-8 text-slate-300" aria-hidden="true" />
          <p className="text-sm font-semibold text-slate-700">No best performer chosen yet</p>
          <p className="text-sm text-slate-500">
            {isAdmin ? "Choose one above." : "Check back soon."}
          </p>
        </div>
      ) : (
        <>
          {/* Latest award */}
          <section className="flex flex-col items-center gap-3 rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 via-white to-white p-6 text-center shadow-sm sm:flex-row sm:text-left">
            <Avatar employee={latest.employee} size="h-16 w-16" />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-700">
                Best performer · {latest.monthLabel}
              </p>
              <p className="mt-1 text-xl font-bold text-slate-900">{latest.employee.name}</p>
              {latest.employee.role && <p className="text-sm text-slate-500">{latest.employee.role}</p>}
              {latest.note && <p className="mt-2 text-sm text-slate-700">“{latest.note}”</p>}
            </div>
            <Trophy className="hidden h-12 w-12 text-amber-400 sm:block" aria-hidden="true" />
          </section>

          {/* All months */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-4 sm:px-6">
              <h2 className="text-base font-bold text-slate-900">All months</h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {awards.length} award{awards.length === 1 ? "" : "s"}
              </p>
            </div>
            <ul className="divide-y divide-slate-100">
              {[latest, ...earlier].map((award) => (
                <li key={award.uuid} className="px-5 py-3 sm:px-6">
                  <div className="flex items-center gap-3">
                    <Avatar employee={award.employee} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {award.employee.name}
                        {award.employee.role && (
                          <span className="ml-2 text-xs font-normal text-slate-500">{award.employee.role}</span>
                        )}
                      </p>
                      {award.note && <p className="truncate text-xs text-slate-500" title={award.note}>{award.note}</p>}
                    </div>
                    <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
                      {award.monthLabel}
                    </span>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => setConfirmUuid(award.uuid)}
                        aria-label={`Remove the award for ${award.monthLabel}`}
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  {isAdmin && confirmUuid === award.uuid && (
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-red-50 px-3 py-2">
                      <p className="text-xs font-medium text-red-800">
                        Remove {award.employee.name} as best performer of {award.monthLabel}?
                      </p>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => remove(award)}
                          className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                        >
                          Remove
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmUuid(null)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
