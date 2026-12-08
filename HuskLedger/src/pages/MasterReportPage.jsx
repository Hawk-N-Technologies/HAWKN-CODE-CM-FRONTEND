import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { downloadMonthExcel, getMaster } from "../api/stock";
import Reveal from "../components/Reveal";
import { useLoad } from "../lib/useLoad";
import { useToday } from "../lib/useToday";
import { fmtNum, monthLabel, shortDate } from "../lib/format";

export default function MasterReportPage() {
  const maxMonth = useToday().slice(0, 7);
  const [params, setParams] = useSearchParams();
  const month = /^\d{4}-\d{2}$/.test(params.get("month") || "") ? params.get("month") : maxMonth;
  const report = useLoad(`master:${month}`, () => getMaster(month));
  const [download, setDownload] = useState({ busy: false, error: "" });
  const handleDownload = async () => {
    setDownload({ busy: true, error: "" });
    try { await downloadMonthExcel(month); setDownload({ busy: false, error: "" }); }
    catch (error) { setDownload({ busy: false, error: error.message || "Download failed." }); }
  };
  return (
    <>
      <Reveal className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-white/50">{monthLabel(month)}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Husk Stock Master Report</h1>
        </div>
        <div className="flex items-end gap-3">
          <label className="text-sm text-white/60">
            Month
            <input type="month" max={maxMonth} value={month} onChange={(e) => e.target.value && setParams({ month: e.target.value }, { replace: true })} className="field mt-1 w-44" />
          </label>
          <button type="button" onClick={handleDownload} disabled={download.busy} className="btn-metal">{download.busy ? "Preparing…" : "Download Excel"}</button>
        </div>
      </Reveal>
      {download.error && <p role="alert" className="alert-error mt-4">{download.error}</p>}
      {report.loading && <p className="mt-6 text-sm text-white/50">Loading…</p>}
      {report.error && <p role="alert" className="alert-error mt-6">{report.error.message}</p>}
      {report.data && (
        <div className="glass mt-6 overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th rowSpan={2}>Date</th><th rowSpan={2}>Time</th>
                <th rowSpan={2} className="num">Yard (Kgs)</th><th rowSpan={2} className="num">Loading Point (Kgs)</th>
                <th colSpan={2} className="text-center">New Milling (Kgs)</th><th rowSpan={2} className="num">Total (Kgs)</th>
              </tr>
              <tr><th className="num">Thin Husk (Kgs)</th><th className="num">Thick Husk (Kgs)</th></tr>
            </thead>
            <tbody>
              {report.data.days.length === 0 && <tr><td colSpan={7} className="text-white/50">No days to show yet for this month.</td></tr>}
              {report.data.days.map((day) => (
                <tr key={day.date}>
                  <td className="font-mono">{shortDate(day.date)}</td><td>06.00 Pm</td>
                  <td className="num">{fmtNum(day.YARD)}</td><td className="num">{fmtNum(day.LOADING)}</td>
                  <td className="num">{fmtNum(day.MILL_THIN)}</td><td className="num">{fmtNum(day.MILL_THICK)}</td>
                  <td className="num font-semibold">{fmtNum(day.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-white/40">Closing stock for each day. Time follows the Excel report: 06.00 Pm.</p>
    </>
  );
}
