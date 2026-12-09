import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { downloadMonthExcel, getMaster, saveReportTime } from "../api/stock";
import Reveal from "../components/Reveal";
import { useLoad } from "../lib/useLoad";
import { useToday } from "../lib/useToday";
import { fmtNum, monthLabel, shortDate } from "../lib/format";

export default function MasterReportPage() {
  const maxDate = useToday();
  const maxMonth = maxDate.slice(0, 7);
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
            Select date
            <input type="date" max={maxDate} value={params.get("date") || `${month}-01`} onChange={(e) => e.target.value && setParams({ month: e.target.value.slice(0, 7), date: e.target.value }, { replace: true })} className="field mt-1 w-48" />
          <span className="mt-1 block text-xs text-white/40">Choose any date in the month to view that month.</span>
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
                  <td className="font-mono">{shortDate(day.date)}</td>
                  <td><ReportTime date={day.date} initial={day.time || "18:00"} onSaved={report.reload} /></td>
                  <td className="num">{fmtNum(day.YARD)}</td><td className="num">{fmtNum(day.LOADING)}</td>
                  <td className="num">{fmtNum(day.MILL_THIN)}</td><td className="num">{fmtNum(day.MILL_THICK)}</td>
                  <td className="num font-semibold">{fmtNum(day.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-white/40">Closing stock for each day. Select the actual reporting time for each date; 06:00 PM is the default.</p>
    </>
  );
}


function ReportTime({ date, initial, onSaved }) {
  const [value, setValue] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const save = async () => {
    setBusy(true);
    setMessage("");
    try {
      await saveReportTime(date, value);
      setMessage("Saved");
      onSaved?.();
    } catch (error) {
      setMessage(error.message || "Could not save time");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex min-w-40 items-center gap-2">
      <input aria-label={`Reporting time for ${date}`} type="time" value={value} onChange={(event) => setValue(event.target.value)} className="field h-9 min-w-0 px-2 text-sm tabular-nums" />
      <button type="button" onClick={save} disabled={busy || !value} className="btn-ghost h-9">
        {busy ? "Saving…" : "Save"}
      </button>
      {message && <span role="status" className="text-xs text-white/60">{message}</span>}
    </div>
  );
}
