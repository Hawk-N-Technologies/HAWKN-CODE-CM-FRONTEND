import { useState } from "react";
import { Link } from "react-router-dom";
import { getToday, listEntries } from "../api/stock";
import EntriesTable from "../components/EntriesTable";
import Reveal from "../components/Reveal";
import { AREAS } from "../constants/locations";
import { fmtNum, fmtWeight, longDate } from "../lib/format";
import { useLoad } from "../lib/useLoad";
import { useToday } from "../lib/useToday";

// The In / Out words each section uses.
const WORDS = {
  YARD: ["In (purchase)", "Out"],
  MILL: ["Produced (thick + thin)", "Out"],
  LOADING: ["In (Yard + New Milling)", "Consumption"],
};

/** / : each section's stock on one day (today by default), the total, and that day's entries. */
export default function TodayPage() {
  const maxDate = useToday();
  const [picked, setPicked] = useState(null); // null = follow today, also past midnight
  const date = picked ?? maxDate;
  const stock = useLoad(`today:${date}`, () => getToday(date));
  const entries = useLoad(`entries:${date}`, () => listEntries({ date }));
  const byArea = Object.fromEntries((stock.data?.areas || []).map((row) => [row.area, row]));

  return (
    <>
      <Reveal className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-white/50">{longDate(date)}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            {date === maxDate ? "Today’s stock" : "Stock on this day"}
          </h1>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm text-white/60">
            Date
            <input type="date" max={maxDate} value={date} onChange={(e) => e.target.value && setPicked(e.target.value === maxDate ? null : e.target.value)} className="field mt-1 w-44" />
          </label>
          <div className="glass px-4 py-2 text-right">
            <p className="text-xs text-white/50">Total closing (all 3)</p>
            <p className="font-mono text-lg whitespace-nowrap tabular-nums" data-testid="total-closing">
              {stock.data ? `${fmtNum(stock.data.total_closing.kg)} kg` : "—"}
            </p>
            <p className="font-mono text-xs text-white/50 tabular-nums">{stock.data ? `${fmtNum(stock.data.total_closing.bags)} bags` : " "}</p>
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

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {AREAS.map((area, i) => {
          const row = byArea[area.key];
          const inQtl = area.unit === "qtl";
          const [inWord, outWord] = WORDS[area.key];
          return (
            <Reveal key={area.key} delay={i * 0.08} className="glass flex flex-col p-5">
              <Link to={area.path} className="text-sm text-white/60 hover:text-white">{area.label} →</Link>
              <p className="mt-3 font-mono text-3xl tabular-nums" data-testid={`closing-${area.key}`}>
                {row ? fmtWeight(row.closing.kg, inQtl) : "—"}
              </p>
              <p className="mt-1 font-mono text-sm text-white/50">{row ? `${fmtNum(row.closing.bags)} bags` : " "}</p>
              <dl className="mt-4 space-y-1 text-xs text-white/50">
                <Line label="Opening" value={row && fmtWeight(row.opening.kg, inQtl)} />
                <Line label={inWord} value={row && fmtWeight(row.in.kg, inQtl)} />
                <Line label={outWord} value={row && fmtWeight(row.out.kg, inQtl)} />
              </dl>
              <Link to={`${area.path}/new?date=${date}`} className="btn-metal mt-5 w-full">
                + Entry
              </Link>
            </Reveal>
          );
        })}
      </div>

      <Reveal className="mt-10">
        <h2 className="text-lg font-semibold">Entries · {longDate(date)}</h2>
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
