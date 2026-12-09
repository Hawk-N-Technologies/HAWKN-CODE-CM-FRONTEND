import { useSearchParams, Link } from "react-router-dom";
import { listEntries, getLedger } from "../api/stock";
import EntriesTable from "../components/EntriesTable";
import Reveal from "../components/Reveal";
import { useLoad } from "../lib/useLoad";
import { useToday } from "../lib/useToday";
import { fmtNum, monthLabel, shortDate } from "../lib/format";

export default function MillingUnitPage() {
  const maxDate = useToday();
  const maxMonth = maxDate.slice(0, 7);
  const [params, setParams] = useSearchParams();
  const month = /^\d{4}-\d{2}$/.test(params.get("month") || "") ? params.get("month") : maxMonth;
  return (
    <>
      <Reveal className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-white/50">{monthLabel(month)}</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">Milling Unit Husk Report</h1>
        </div>
        <label className="text-sm text-white/60">
          Select date
          <input type="date" max={maxDate} value={params.get("date") || `${month}-01`} onChange={(e) => e.target.value && setParams({ month: e.target.value.slice(0, 7), date: e.target.value }, { replace: true })} className="field mt-1 w-48" />
          <span className="mt-1 block text-xs text-white/40">Choose any date in the month to view that month.</span>
        </label>
      </Reveal>
      <NewMillingStockDetails month={month} />
      <LoadingPointDetails month={month} />
    </>
  );
}

function NewMillingStockDetails({ month }) {
  const result = useLoad(`milling-production:${month}`, async () => {
    const [thick, thin] = await Promise.all([
      listEntries({ month, location: "MILL_THICK", kind: "IN" }),
      listEntries({ month, location: "MILL_THIN", kind: "IN" }),
    ]);
    return { thick, thin };
  });

  const grouped = {};
  for (const [type, entries] of [["thick", result.data?.thick || []], ["thin", result.data?.thin || []]]) {
    for (const entry of entries) {
      const key = `${entry.date}|${entry.batch_no || ""}`;
      const row = grouped[key] || {
        date: entry.date, batch_no: entry.batch_no || "",
        thick_bags: 0, thick_loose: 0, thick_qtl: 0,
        thin_bags: 0, thin_loose: 0, thin_qtl: 0,
      };
      row[`${type}_bags`] += Number(entry.bags || 0);
      row[`${type}_loose`] += Number(entry.loose_qtl || 0);
      row[`${type}_qtl`] += Number(entry.kg || 0) / 100;
      grouped[key] = row;
    }
  }
  const rows = Object.values(grouped).sort((a, b) => a.date.localeCompare(b.date) || a.batch_no.localeCompare(b.batch_no));

  return (
    <Reveal className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">New Milling Stock Details</h2>
        <div className="flex flex-wrap gap-2">
          <Link to="/entries/new?location=MILL_THICK" className="btn-metal">+ Thick Husk</Link>
          <Link to="/entries/new?location=MILL_THIN" className="btn-metal">+ Thin Husk</Link>
        </div>
      </div>
      {result.loading && <p className="mt-3 text-sm text-white/50">Loading…</p>}
      {result.error && <p role="alert" className="alert-error mt-3">{result.error.message}</p>}
      {result.data && (
        <div className="glass mt-3 overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr><th rowSpan={2}>Date</th><th rowSpan={2}>B.No</th><th colSpan={3} className="text-center">Thick Husk</th><th colSpan={3} className="text-center">Thin Husk</th><th rowSpan={2} className="num">Tot No.of Bags</th><th rowSpan={2} className="num">Total Qtl</th></tr>
              <tr><th className="num">No.of Bags</th><th className="num">Loose Qty (qtl)</th><th className="num">Qtl</th><th className="num">No.of Bags</th><th className="num">Loose Qty (qtl)</th><th className="num">Qtl</th></tr>
            </thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={10} className="text-white/50">No entries yet.</td></tr>}
              {rows.map((row) => <tr key={`${row.date}-${row.batch_no}`}>
                <td className="font-mono">{shortDate(row.date)}</td><td>{row.batch_no || "—"}</td>
                <td className="num">{fmtNum(row.thick_bags)}</td><td className="num">{fmtNum(row.thick_loose)}</td><td className="num">{fmtNum(row.thick_qtl)}</td>
                <td className="num">{fmtNum(row.thin_bags)}</td><td className="num">{fmtNum(row.thin_loose)}</td><td className="num">{fmtNum(row.thin_qtl)}</td>
                <td className="num">{fmtNum(row.thick_bags + row.thin_bags)}</td><td className="num">{fmtNum(row.thick_qtl + row.thin_qtl)}</td>
              </tr>)}
            </tbody>
            {rows.length > 0 && <tfoot><tr><th colSpan={2}>Total</th>
              <th className="num">{fmtNum(rows.reduce((sum, row) => sum + row.thick_bags, 0))}</th><th className="num">{fmtNum(rows.reduce((sum, row) => sum + row.thick_loose, 0))}</th><th className="num">{fmtNum(rows.reduce((sum, row) => sum + row.thick_qtl, 0))}</th>
              <th className="num">{fmtNum(rows.reduce((sum, row) => sum + row.thin_bags, 0))}</th><th className="num">{fmtNum(rows.reduce((sum, row) => sum + row.thin_loose, 0))}</th><th className="num">{fmtNum(rows.reduce((sum, row) => sum + row.thin_qtl, 0))}</th>
              <th className="num">{fmtNum(rows.reduce((sum, row) => sum + row.thick_bags + row.thin_bags, 0))}</th><th className="num">{fmtNum(rows.reduce((sum, row) => sum + row.thick_qtl + row.thin_qtl, 0))}</th>
            </tr></tfoot>}
          </table>
        </div>
      )}
      <h3 className="mt-5 text-base font-semibold">Thick Husk entries</h3>
      <EntryList month={month} location="MILL_THICK" onChanged={result.reload} />
      <h3 className="mt-5 text-base font-semibold">Thin Husk entries</h3>
      <EntryList month={month} location="MILL_THIN" onChanged={result.reload} />
    </Reveal>
  );
}

function EntryList({ month, location, onChanged }) {
  const result = useLoad(`milling-entries:${month}:${location}`, () => listEntries({ month, location }));
  return <EntriesTable result={result} showDate onChanged={() => { result.reload(); onChanged?.(); }} />;
}

function LoadingPointDetails({ month }) {
  const result = useLoad(`milling-loading:${month}`, () => getLedger(month, "LOADING"));
  return (
    <Reveal className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Husk Loading Point Stock</h2>
        <Link to="/entries/new?location=LOADING&unit=qtl" className="btn-metal">+ New entry</Link>
      </div>
      {result.loading && <p className="mt-3 text-sm text-white/50">Loading…</p>}
      {result.error && <p role="alert" className="alert-error mt-3">{result.error.message}</p>}
      {result.data && (
        <div className="glass mt-3 overflow-x-auto">
          <table className="data-table">
            <thead><tr><th rowSpan={2}>Date</th><th colSpan={2} className="text-center">IN</th><th colSpan={2} className="text-center">Consumption</th><th colSpan={2} className="text-center">Remaining Stock</th></tr><tr><th className="num">No. of Bags</th><th className="num">Qtl</th><th className="num">No. of Bags</th><th className="num">Qtl</th><th className="num">No. of Bags</th><th className="num">Qtl</th></tr></thead>
            <tbody>
              {result.data.days.length === 0 && <tr><td colSpan={7} className="text-white/50">No days to show yet for this month.</td></tr>}
              {result.data.days.map((day) => {
                // Excel IN carries forward the previous Remaining Stock, then adds today's receipts.
                const inBags = Number(day.opening.bags) + Number(day.in.bags);
                const inQtl = (Number(day.opening.kg) + Number(day.in.kg)) / 100;
                return (
                  <tr key={day.date}>
                    <td className="font-mono">{shortDate(day.date)}</td>
                    <td className="num">{fmtNum(inBags)}</td>
                    <td className="num">{fmtNum(inQtl)}</td>
                    <td className="num">{fmtNum(day.out.bags)}</td>
                    <td className="num">{fmtNum(Number(day.out.kg) / 100)}</td>
                    <td className="num">{fmtNum(day.closing.bags)}</td>
                    <td className="num">{fmtNum(Number(day.closing.kg) / 100)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-white/40">IN carries forward the previous Remaining Stock plus today's receipts. Remaining Stock = IN - Consumption. 1 qtl = 100 kg.</p>
      <h3 className="mt-5 text-base font-semibold">Loading Point entries</h3>
      <EntryList month={month} location="LOADING" onChanged={result.reload} />
    </Reveal>
  );
}
