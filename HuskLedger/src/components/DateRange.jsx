import { shortDate } from "../lib/format";
import { useToday } from "../lib/useToday";

/** From (optional) – To pickers. shown: {from, to} the server used, for the label. */
export default function DateRange({ range, setRange, shown }) {
  const today = useToday();
  const to = range.to || today;
  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="text-sm text-white/60">
        From <span className="text-white/40">(optional)</span>
        <input
          type="date"
          max={to}
          value={range.from}
          onChange={(e) => setRange({ from: e.target.value })}
          className="field mt-1 w-40"
          aria-label="From date (optional)"
        />
      </label>
      <label className="text-sm text-white/60">
        To
        <input
          type="date"
          min={range.from || undefined}
          max={today}
          value={to}
          onChange={(e) => setRange({ to: e.target.value === today ? "" : e.target.value })}
          className="field mt-1 w-40"
          aria-label="To date"
        />
      </label>
      {(range.from || range.to) && (
        <button type="button" onClick={() => setRange({ from: "", to: "" })} className="btn-ghost h-10">
          This month
        </button>
      )}
      {shown && (
        <p className="w-full text-xs text-white/40 sm:w-auto sm:pb-3" data-testid="range-shown">
          Showing {shortDate(shown.from)} – {shortDate(shown.to)}
        </p>
      )}
    </div>
  );
}
