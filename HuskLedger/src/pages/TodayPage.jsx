import { useState } from "react";
import { Link } from "react-router-dom";
import { getToday, listEntries } from "../api/stock";
import EntriesTable from "../components/EntriesTable";
import Reveal from "../components/Reveal";
import { LOCATIONS } from "../constants/locations";
import { fmtNum, fmtWeight, longDate } from "../lib/format";
import { useLoad } from "../lib/useLoad";
import { useToday } from "../lib/useToday";

export default function TodayPage() {
  const maxDate = useToday();
  const [picked, setPicked] = useState(null); // null = follow today, also past midnight
  const date = picked ?? maxDate;
  const stock = useLoad(`today:${date}`, () => getToday(date));
  const entries = useLoad(`entries:${date}`, () => listEntries({ date }));
  const byLocation = Object.fromEntries((stock.data?.locations || []).map((row) => [row.location, row]));

  return (
    <>
      <Reveal className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-white/50">{longDate(date)}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">
            {date === maxDate ? "Today’s stock" : "Stock on this day"}
          </h1>
        </div>
        <div className="flex items-end gap-3">
          <label className="text-sm text-white/60">
            Date
            <input type="date" max={maxDate} value={date} onChange={(e) => e.target.value && setPicked(e.target.value === maxDate ? null : e.target.value)} className="field mt-1 w-44" />
          </label>
          <div className="glass px-4 py-2 text-right">
            <p className="text-xs text-white/50">Total closing</p>
            <p className="font-mono text-lg whitespace-nowrap tabular-nums" data-testid="total-closing">
              {stock.data ? `${fmtNum(stock.data.total_closing_kg)} kg` : "—"}
            </p>
          </div>
        </div>
      </Reveal>

      {stock.error && (
        <p role="alert" className="alert-error mt-6">
          {stock.error.message}{" "}
          <button type="button" onClick={stock.reload} className="underline">
            Try again
          </button>
        </p>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {LOCATIONS.map((loc, i) => {
          const row = byLocation[loc.key];
          return (
            <Reveal key={loc.key} delay={i * 0.08} className="glass flex flex-col p-5" >
              <p className="text-sm text-white/60">{loc.label}</p>
              <p className="mt-3 font-mono text-3xl tabular-nums" data-testid={`closing-${loc.key}`}>
                {row ? fmtWeight(row.closing.kg, loc.mill) : "—"}
              </p>
              <p className="mt-1 font-mono text-sm text-white/50">{row ? `${fmtNum(row.closing.bags)} bags` : " "}</p>
              <dl className="mt-4 space-y-1 text-xs text-white/50">
                <Line label="Opening" value={row && fmtWeight(row.opening.kg, loc.mill)} />
                <Line label={loc.inLabel} value={row && fmtWeight(row.in.kg, loc.mill)} />
                <Line label={loc.outLabel} value={row && fmtWeight(row.out.kg, loc.mill)} />
              </dl>
              <Link to={`/entries/new?location=${loc.key}&date=${date}`} className="btn-metal mt-5 w-full">
                + Entry
              </Link>
            </Reveal>
          );
        })}
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        <MovementTotal title="Today's IN entries" entries={entries.data || []} kind="IN" />
        <MovementTotal title="Today's OUT / Consumption entries" entries={entries.data || []} kind="OUT" />
      </div>

      <Reveal className="mt-10">
        <h2 className="text-lg font-semibold">Today's Entries · {longDate(date)}</h2>
        <EntriesTable result={entries} showLocation onChanged={() => {
            entries.reload();
            stock.reload();
          }}
        />
      </Reveal>
    </>
  );
}

function Line({ label, value }) {
  return (
    <div className="flex justify-between gap-2">
      <dt>{label}</dt>
      <dd className="font-mono tabular-nums">{value || "—"}</dd>
    </div>
  );
}


function MovementTotal({ title, entries, kind }) {
  const rows = entries.filter((entry) => entry.kind === kind);
  const bags = rows.reduce((sum, entry) => sum + Number(entry.bags || 0), 0);
  const kg = rows.reduce((sum, entry) => sum + Number(entry.kg || 0), 0);
  return (
    <div className="glass p-4">
      <p className="text-sm text-white/60">{title}</p>
      <p className="mt-2 font-mono text-xl font-semibold tabular-nums">{fmtNum(bags)} bags</p>
      <p className="font-mono text-lg tabular-nums">{fmtNum(kg)} kg</p>
      <p className="mt-1 text-xs text-white/40">{rows.length} entries</p>
    </div>
  );
}
