import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { downloadMonthExcel, getLedger, getMaster, listEntries } from "../api/stock";
import EntriesTable from "../components/EntriesTable";
import Reveal from "../components/Reveal";
import { LOCATIONS, LOCATION_BY_KEY } from "../constants/locations";
import { fmtNum, kgToQtl, monthLabel, shortDate } from "../lib/format";
import { useLoad } from "../lib/useLoad";
import { useToday } from "../lib/useToday";

const VIEWS = [...LOCATIONS.map((l) => ({ key: l.key, label: l.label })), { key: "MASTER", label: "Master" }];

/** /ledger?month=2026-12&view=YARD|LOADING|MILL_THICK|MILL_THIN|MASTER */
export default function LedgerPage() {
  const maxDate = useToday();
  const maxMonth = maxDate.slice(0, 7);
  const [params, setParams] = useSearchParams();
  const month = /^\d{4}-\d{2}$/.test(params.get("month") || "") ? params.get("month") : maxMonth;
  const view = VIEWS.some((v) => v.key === params.get("view")) ? params.get("view") : "YARD";
  const go = (next) => setParams({ month, view, ...next }, { replace: true });
  const [download, setDownload] = useState({ busy: false, error: "" });

  const handleDownload = async () => {
    setDownload({ busy: true, error: "" });
    try {
      await downloadMonthExcel(month);
      setDownload({ busy: false, error: "" });
    } catch (err) {
      setDownload({ busy: false, error: err.message || "Download failed." });
    }
  };

  return (
    <>
      <Reveal className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-white/50">{monthLabel(month)}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Ledger</h1>
        </div>
        <div className="flex items-end gap-3">
          <label className="text-sm text-white/60">
            Select date
            <input type="date" max={maxDate} value={params.get("date") || `${month}-01`} onChange={(e) => e.target.value && go({ month: e.target.value.slice(0, 7), date: e.target.value })} className="field mt-1 w-48" />
          <span className="mt-1 block text-xs text-white/40">Choose any date in the month to view that month.</span>
          </label>
          <button type="button" onClick={handleDownload} disabled={download.busy} className="btn-metal">
            {download.busy ? "Preparing…" : "Download Excel"}
          </button>
        </div>
      </Reveal>

      {download.error && (
        <p role="alert" className="alert-error mt-4">
          {download.error}
        </p>
      )}

      <div role="tablist" aria-label="Ledger view" className="mt-6 flex flex-wrap gap-2">
        {VIEWS.map((v) => (
          <button key={v.key} type="button" role="tab" aria-selected={view === v.key} onClick={() => go({ view: v.key })} className={`tab ${view === v.key ? "tab-on" : ""}`}>
            {v.label}
          </button>
        ))}
      </div>

      {view === "MASTER" ? <MasterView month={month} /> : <LocationView key={`${view}-${month}`} month={month} location={view} />}
    </>
  );
}

function LocationView({ month, location }) {
  const loc = LOCATION_BY_KEY[location];
  const ledger = useLoad(`ledger:${month}:${location}`, () => getLedger(month, location));
  const entries = useLoad(`entries:${month}:${location}`, () => listEntries({ month, location }));
  const w = (kg) => fmtNum(loc.mill ? kgToQtl(kg) : kg);
  const unit = loc.mill ? "qtl" : "kg";

  return (
    <>
      <Status result={ledger} />
      {ledger.data && (
        <div className="glass mt-4 overflow-x-auto">
          <table className="data-table" data-testid="ledger-table">
            <thead>
              <tr>
                <th rowSpan={2}>Date</th>
                <th colSpan={2} className="text-center">Opening</th>
                <th colSpan={2} className="text-center">{loc.inLabel}</th>
                <th colSpan={2} className="text-center">{loc.outLabel}</th>
                <th colSpan={2} className="text-center">Closing</th>
              </tr>
              <tr>
                {[0, 1, 2, 3].map((i) => (
                  <Pair key={i} unit={unit} />
                ))}
              </tr>
            </thead>
            <tbody>
              {ledger.data.days.length === 0 && (
                <tr>
                  <td colSpan={9} className="text-white/50">No days to show yet for this month.</td>
                </tr>
              )}
              {ledger.data.days.map((d) => {
                const quiet = d.in.kg === 0 && d.out.kg === 0;
                return (
                  <tr key={d.date} className={quiet ? "text-white/40" : ""}>
                    <td className="font-mono">{shortDate(d.date)}</td>
                    {["opening", "in", "out", "closing"].map((part) => (
                      <Cells key={part} bags={d[part].bags} weight={w(d[part].kg)} />
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="mt-10 text-lg font-semibold">
        {loc.label} entries · {monthLabel(month)}
      </h2>
      <EntriesTable
        result={entries}
        showDate
        onChanged={() => {
          entries.reload();
          ledger.reload();
        }}
      />
    </>
  );
}

function MasterView({ month }) {
  const master = useLoad(`master:${month}`, () => getMaster(month));
  // Same column order as the Husk Stock Master Report
  const cols = ["YARD", "LOADING", "MILL_THIN", "MILL_THICK"];
  return (
    <>
      <Status result={master} />
      {master.data && (
        <div className="glass mt-4 overflow-x-auto">
          <table className="data-table" data-testid="master-table">
            <thead>
              <tr>
                <th>Date</th>
                {cols.map((c) => (
                  <th key={c} className="num">{LOCATION_BY_KEY[c].label} (kg)</th>
                ))}
                <th className="num">Total (kg)</th>
              </tr>
            </thead>
            <tbody>
              {master.data.days.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-white/50">No days to show yet for this month.</td>
                </tr>
              )}
              {master.data.days.map((d) => (
                <tr key={d.date}>
                  <td className="font-mono">{shortDate(d.date)}</td>
                  {cols.map((c) => (
                    <td key={c} className="num">{fmtNum(d[c])}</td>
                  ))}
                  <td className="num font-semibold">{fmtNum(d.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-white/40">Closing stock at the end of each day.</p>
    </>
  );
}

function Status({ result }) {
  if (result.loading) return <p className="mt-4 text-sm text-white/50">Loading…</p>;
  if (result.error) {
    return (
      <p role="alert" className="alert-error mt-4">
        {result.error.message}{" "}
        <button type="button" onClick={result.reload} className="underline">
          Try again
        </button>
      </p>
    );
  }
  return null;
}

function Pair({ unit }) {
  return (
    <>
      <th className="num">Bags</th>
      <th className="num">{unit}</th>
    </>
  );
}

function Cells({ bags, weight }) {
  return (
    <>
      <td className="num">{fmtNum(bags)}</td>
      <td className="num">{weight}</td>
    </>
  );
}
