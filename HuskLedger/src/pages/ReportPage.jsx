import { useState } from "react";
import { downloadExcel, getReport } from "../api/stock";
import DateRange from "../components/DateRange";
import ReportTabs from "../components/ReportTabs";
import Reveal from "../components/Reveal";
import { AREAS, AREA_BY_KEY } from "../constants/locations";
import { fmtNum, shortDate } from "../lib/format";
import { useLoad } from "../lib/useLoad";
import { useRange } from "../lib/useRange";

const ALL = AREAS.map((a) => a.key);

/** /report: closing stock of the chosen sections per day, and their exact sum (kg). */
export default function ReportPage() {
  const [range, setRange] = useRange();
  const [chosen, setChosen] = useState(ALL);
  const areas = ALL.filter((key) => chosen.includes(key)); // always in the fixed order
  const report = useLoad(`report:${areas.join(",")}:${range.from}:${range.to}`, () =>
    areas.length ? getReport(areas, range) : Promise.resolve(null),
  );
  const [download, setDownload] = useState({ busy: false, error: "" });
  const toggle = (key) => setChosen((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  const combined = areas.length > 1;
  const days = report.data?.days || [];
  const last = days.at(-1);

  const save = async () => {
    setDownload({ busy: true, error: "" });
    try {
      await downloadExcel({ from: report.data.from, to: report.data.to });
      setDownload({ busy: false, error: "" });
    } catch (err) {
      setDownload({ busy: false, error: err.message || "Could not download." });
    }
  };

  return (
    <>
      <Reveal className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-white/50">Closing stock · bags and kg</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Report</h1>
        </div>
        <button type="button" onClick={save} disabled={!report.data || download.busy} className="btn-ghost h-10 border border-white/15">
          {download.busy ? "Preparing…" : "Download Excel"}
        </button>
      </Reveal>
      <ReportTabs />

      <Reveal className="mt-6 space-y-4">
        <fieldset>
          <legend className="text-sm text-white/60">Sections <span className="text-white/40">(choose one or more)</span></legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {AREAS.map((a) => (
              <label key={a.key} className={`choice ${chosen.includes(a.key) ? "choice-on" : ""}`}>
                <input type="checkbox" checked={chosen.includes(a.key)} onChange={() => toggle(a.key)} className="sr-only" />
                {chosen.includes(a.key) ? "✓ " : ""}{a.label}
              </label>
            ))}
            <button type="button" onClick={() => setChosen(ALL)} className="btn-ghost">All</button>
          </div>
        </fieldset>
        <DateRange range={range} setRange={setRange} shown={report.data} />
      </Reveal>
      {download.error && <p role="alert" className="alert-error mt-3">{download.error}</p>}

      {areas.length === 0 && <p className="alert-warn mt-6">Choose at least one section.</p>}
      {report.loading && areas.length > 0 && <p className="mt-6 text-sm text-white/50">Loading…</p>}
      {report.error && (
        <p role="alert" className="alert-error mt-6">
          {report.error.message}{" "}
          <button type="button" onClick={report.reload} className="underline">Try again</button>
        </p>
      )}

      {report.data && last && (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {areas.map((key) => (
            <Card key={key} title={`${AREA_BY_KEY[key].label} · ${shortDate(last.date)}`} value={last[key]} testId={`report-closing-${key}`} />
          ))}
          {combined && <Card title={`Combined · ${shortDate(last.date)}`} value={last.combined} strong testId="report-combined" />}
        </div>
      )}

      {report.data && (
        <div className="glass mt-6 overflow-x-auto">
          <table className="data-table" data-testid="report-table">
            <thead>
              <tr>
                <th rowSpan={2}>Date</th>
                {areas.map((key) => (
                  <th key={key} colSpan={2} className="border-l border-white/10 text-center">{AREA_BY_KEY[key].label}</th>
                ))}
                {combined && <th colSpan={2} className="border-l border-white/10 text-center text-white">Combined</th>}
              </tr>
              <tr>
                {[...areas, ...(combined ? ["combined"] : [])].flatMap((key) => [
                  <th key={`${key}-b`} className="num border-l border-white/10">Bags</th>,
                  <th key={`${key}-k`} className="num">Kgs</th>,
                ])}
              </tr>
            </thead>
            <tbody>
              {days.length === 0 && (
                <tr><td colSpan={1 + 2 * (areas.length + (combined ? 1 : 0))} className="text-white/50">No days to show for these dates.</td></tr>
              )}
              {days.map((day) => (
                <tr key={day.date}>
                  <td className="font-mono">{shortDate(day.date)}</td>
                  {[...areas, ...(combined ? ["combined"] : [])].flatMap((key) => [
                    <td key={`${key}-b`} className="num border-l border-white/10">{fmtNum(day[key].bags)}</td>,
                    <td key={`${key}-k`} className={`num ${key === "combined" ? "font-semibold text-white" : ""}`}>{fmtNum(day[key].kg)}</td>,
                  ])}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function Card({ title, value, strong, testId }) {
  return (
    <div className={`glass p-4 ${strong ? "ring-1 ring-husk/40" : ""}`}>
      <p className="text-xs text-white/50">{title}</p>
      <p className="mt-2 font-mono text-xl font-semibold tabular-nums" data-testid={testId}>{fmtNum(value.kg)} kg</p>
      <p className="font-mono text-sm text-white/50 tabular-nums">{fmtNum(value.bags)} bags</p>
    </div>
  );
}
