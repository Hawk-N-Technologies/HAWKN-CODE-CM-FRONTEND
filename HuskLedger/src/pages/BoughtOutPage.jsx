import { useSearchParams, Link } from "react-router-dom";
import { getLedger } from "../api/stock";
import Reveal from "../components/Reveal";
import { useLoad } from "../lib/useLoad";
import { useToday } from "../lib/useToday";
import { fmtNum, monthLabel, shortDate } from "../lib/format";

export default function BoughtOutPage() {
  const maxMonth = useToday().slice(0, 7);
  const [params, setParams] = useSearchParams();
  const month = /^\d{4}-\d{2}$/.test(params.get("month") || "") ? params.get("month") : maxMonth;
  const setMonth = (value) => setParams(value ? { month: value } : {}, { replace: true });

  return (
    <>
      <Reveal className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-white/50">{monthLabel(month)}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Bought Out - Husk Stock Report</h1>
        </div>
        <label className="text-sm text-white/60">
          Month
          <input type="month" max={maxMonth} value={month} onChange={(e) => setMonth(e.target.value)} className="field mt-1 w-44" />
        </label>
      </Reveal>
      <ReportSection title="Yard Husk Stock Details" location="YARD" month={month} outLabel="OUT" />
      <ReportSection title="Husk Loading Area Stock Details" location="LOADING" month={month} outLabel="Consumption" />
    </>
  );
}

function ReportSection({ title, location, month, outLabel }) {
  const report = useLoad(`bought-out:${month}:${location}`, () => getLedger(month, location));
  return (
    <Reveal className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">{title}</h2>
        <Link to={`/entries/new?location=${location}`} className="btn-metal">+ New entry</Link>
      </div>
      {report.loading && <p className="mt-3 text-sm text-white/50">Loading…</p>}
      {report.error && <p role="alert" className="alert-error mt-3">{report.error.message}</p>}
      {report.data && (
        <div className="glass mt-3 overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th rowSpan={2}>Date</th>
                <th colSpan={2} className="text-center">IN</th>
                <th colSpan={location === "YARD" ? 3 : 2} className="text-center">{outLabel}</th>
                <th colSpan={2} className="text-center">CLOSING</th>
              </tr>
              <tr>
                <th className="num">Husk stock (In Bags)</th><th className="num">Husk Stock (In Kgs)</th>
                <th className="num">Husk stock (In Bags)</th><th className="num">Husk Stock (In Kgs)</th>{location === "YARD" && <th className="num">Avg .WT</th>}
                <th className="num">Husk stock (In Bags)</th><th className="num">Husk Stock (In Kgs)</th>
              </tr>
            </thead>
            <tbody>
              {report.data.days.length === 0 && <tr><td colSpan={location === "YARD" ? 8 : 7} className="text-white/50">No days to show yet for this month.</td></tr>}
              {report.data.days.map((day) => {
                const inBags = Number(day.opening.bags) + Number(day.in.bags);
                const inKg = Number(day.opening.kg) + Number(day.in.kg);
                const average = Number(day.out.bags) ? Number(day.out.kg) / Number(day.out.bags) : null;
                return (
                  <tr key={day.date}>
                    <td className="font-mono">{shortDate(day.date)}</td>
                    <td className="num">{fmtNum(inBags)}</td><td className="num">{fmtNum(inKg)}</td>
                    <td className="num">{fmtNum(day.out.bags)}</td><td className="num">{fmtNum(day.out.kg)}</td>{location === "YARD" && <td className="num">{average == null ? "—" : fmtNum(average)}</td>}
                    <td className="num">{fmtNum(day.closing.bags)}</td><td className="num">{fmtNum(day.closing.kg)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Reveal>
  );
}
