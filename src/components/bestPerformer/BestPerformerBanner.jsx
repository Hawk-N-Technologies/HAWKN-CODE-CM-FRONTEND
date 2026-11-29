import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, Trophy } from "lucide-react";
import { getLatestBestPerformer } from "../../services/bestPerformerService";

/**
 * P10 — slim "Best performer of the month" banner on every staff Overview.
 * Shows nothing until an award exists (and nothing if loading fails), so it
 * never gets in the way of the dashboard.
 */

const initials = (name) =>
  String(name)
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

export default function BestPerformerBanner({ listPath }) {
  const [award, setAward] = useState(null);

  useEffect(() => {
    let active = true;
    getLatestBestPerformer()
      .then((data) => {
        if (active) setAward(data);
      })
      .catch(() => {
        // Not important enough to show an error on the dashboard
      });
    return () => {
      active = false;
    };
  }, []);

  if (!award) return null;

  return (
    <section
      aria-label="Best performer of the month"
      className="mb-5 flex flex-col gap-3 overflow-hidden rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 via-white to-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-5"
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
          <Trophy className="h-5 w-5" aria-hidden="true" />
        </span>

        {award.employee.photoUrl ? (
          <img
            src={award.employee.photoUrl}
            alt=""
            className="hidden h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-amber-200 sm:block"
          />
        ) : (
          <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full bg-cm-navy-950 text-sm font-bold text-white ring-2 ring-amber-200 sm:flex">
            {initials(award.employee.name)}
          </span>
        )}

        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-amber-700">
            Best performer · {award.monthLabel}
          </p>
          <p className="truncate text-base font-bold text-slate-900">
            {award.employee.name}
            {award.employee.role && (
              <span className="ml-2 text-xs font-medium text-slate-500">{award.employee.role}</span>
            )}
          </p>
          {award.note && (
            <p className="truncate text-xs text-slate-600" title={award.note}>
              “{award.note}”
            </p>
          )}
        </div>
      </div>

      <Link
        to={listPath}
        className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg px-2 py-1 text-xs font-semibold text-amber-800 transition hover:bg-amber-100 sm:self-center"
      >
        All best performers
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Link>
    </section>
  );
}
