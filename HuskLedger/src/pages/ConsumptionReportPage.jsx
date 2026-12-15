import { useState } from "react";
import { downloadExcel, getArea, listEntries } from "../api/stock";
import DateRange from "../components/DateRange";
import EntriesTable from "../components/EntriesTable";
import ReportTabs from "../components/ReportTabs";
import Reveal from "../components/Reveal";
import { fmtAvg, fmtNum, shortDate, sumAmounts } from "../lib/format";
import { useLoad } from "../lib/useLoad";
import { useRange } from "../lib/useRange";
import { useToday } from "../lib/useToday";

/** /report/consumption: Husk Loading Area consumption per day, its total, and the consumption entries. */
export default function ConsumptionReportPage() {
  const today = useToday();
  const [range, setRange] = useRange();
  const key = `${range.from}:${range.to}`;
  const table = useLoad(`consumption:${key}`, () => getArea("LOADING", range));
  const entries = useLoad(`consumption-entries:${key}`, () =>
    listEntries({ area: "LOADING", location: "LOADING", kind: "OUT", from: range.from, to: range.to || today }),
  );
  const [download, setDownload] = useState({ busy: false, error: "" });
  const days = table.data?.days || [];
  const total = sumAmounts(days.map((d) => d.out));

  const save = async () => {
    setDownload({ busy: true, error: "" });
    try {
      await downloadExcel({ from: table.data.from, to: table.data.to });
      setDownload({ busy: false, error: "" });
    } catch (err) {
      setDownload({ busy: false, error: err.message || "Could not download." });
    }
  };

  return (
    <>
      <Reveal className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-white/50">Husk Loading Area · weights in kg</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Consumption report</h1>
        </div>
        <button type="button" onClick={save} disabled={!table.data || download.busy} className="btn-ghost h-10 border border-white/15">
          {download.busy ? "Preparing…" : "Download Excel"}
        </button>
      </Reveal>
      <ReportTabs />

      <Reveal className="mt-6">
        <DateRange range={range} setRange={setRange} shown={table.data} />
      </Reveal>
      {download.error && <p role="alert" className="alert-error mt-3">{download.error}</p>}

      {table.loading && <p className="mt-6 text-sm text-white/50">Loading…</p>}
      {table.error && (
        <p role="alert" className="alert-error mt-6">
          {table.error.message}{" "}
          <button type="button" onClick={table.reload} className="underline">Try again</button>
        </p>
      )}

      {table.data && (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="glass p-4 ring-1 ring-husk/40">
              <p className="text-xs text-white/50">Total consumption · {shortDate(table.data.from)} – {shortDate(table.data.to)}</p>
              <p className="mt-2 font-mono text-xl font-semibold tabular-nums" data-testid="consumption-total">{fmtNum(total.kg)} kg</p>
              <p className="font-mono text-sm text-white/50 tabular-nums">{fmtNum(total.bags)} bags</p>
            </div>
            <div className="glass p-4">
              <p className="text-xs text-white/50">Average weight per bag</p>
              <p className="mt-2 font-mono text-xl font-semibold tabular-nums">{fmtAvg(total.kg, total.bags, false)} kg</p>
            </div>
            <div className="glass p-4">
              <p className="text-xs text-white/50">Days with consumption</p>
              <p className="mt-2 font-mono text-xl font-semibold tabular-nums">
                {days.filter((d) => d.out.bags || d.out.kg).length} of {days.length}
              </p>
            </div>
          </div>

          <div className="glass mt-6 overflow-x-auto">
            <table className="data-table" data-testid="consumption-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th className="num">Bags</th>
                  <th className="num">Avg Wt (kg/bag)</th>
                  <th className="num">Kgs</th>
                </tr>
              </thead>
              <tbody>
                {days.length === 0 && (
                  <tr><td colSpan={4} className="text-white/50">No days to show for these dates.</td></tr>
                )}
                {days.map((day) => (
                  <tr key={day.date}>
                    <td className="font-mono">{shortDate(day.date)}</td>
                    <td className="num">{fmtNum(day.out.bags)}</td>
                    <td className="num">{fmtAvg(day.out.kg, day.out.bags, false)}</td>
                    <td className="num">{fmtNum(day.out.kg)}</td>
                  </tr>
                ))}
              </tbody>
              {days.length > 0 && (
                <tfoot>
                  <tr className="border-t border-white/15 font-semibold" data-testid="consumption-total-row">
                    <td>Total</td>
                    <td className="num">{fmtNum(total.bags)}</td>
                    <td className="num">{fmtAvg(total.kg, total.bags, false)}</td>
                    <td className="num">{fmtNum(total.kg)}</td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </>
      )}

      <Reveal className="mt-10">
        <h2 className="text-lg font-semibold">Consumption entries</h2>
        <EntriesTable result={entries} showDate onChanged={() => {
          entries.reload();
          table.reload();
        }}
        />
      </Reveal>
    </>
  );
}
