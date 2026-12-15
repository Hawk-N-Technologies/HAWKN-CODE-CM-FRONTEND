import { useState } from "react";
import { Link } from "react-router-dom";
import { downloadExcel, getArea, listEntries } from "../api/stock";
import DateRange from "../components/DateRange";
import EntriesTable from "../components/EntriesTable";
import Reveal from "../components/Reveal";
import { AREA_BY_KEY } from "../constants/locations";
import { fmtAvg, fmtNum, fmtQtl, shortDate } from "../lib/format";
import { useLoad } from "../lib/useLoad";
import { useRange } from "../lib/useRange";
import { useToday } from "../lib/useToday";

// Column groups per section, in the same order as the Excel sheets. Each cell: (row) -> text.
// New Milling follows the client's order: Opening, Thick, Thin, Total, Out, Closing.
const kg = (part) => [
  { head: "Bags", cell: (r) => fmtNum(r[part].bags) },
  { head: "Kgs", cell: (r) => fmtNum(r[part].kg) },
];
const qtl = (part) => [
  { head: "Bags", cell: (r) => fmtNum(r[part].bags) },
  { head: "Qtl", cell: (r) => fmtQtl(r[part].kg) },
];

const GROUPS = {
  YARD: [
    { title: "Opening", cols: kg("opening") },
    { title: "In (purchase)", cols: kg("in") },
    {
      title: "Out",
      cols: [
        { head: "Bags", cell: (r) => fmtNum(r.out.bags) },
        { head: "Avg Wt (kg/bag)", cell: (r) => fmtAvg(r.out.kg, r.out.bags, false) },
        { head: "Kgs", cell: (r) => fmtNum(r.out.kg) },
      ],
    },
    { title: "Closing", cols: kg("closing") },
  ],
  MILL: [
    { title: "Opening", cols: qtl("opening") },
    {
      title: "Thick Husk",
      cols: [
        { head: "Bags", cell: (r) => fmtNum(r.thick.bags) },
        { head: "Loose Qty", cell: (r) => fmtNum(r.thick.loose_qtl) },
        { head: "Qtl", cell: (r) => fmtQtl(r.thick.kg) },
      ],
    },
    {
      title: "Thin Husk",
      cols: [
        { head: "Bags", cell: (r) => fmtNum(r.thin.bags) },
        { head: "Loose Qty", cell: (r) => fmtNum(r.thin.loose_qtl) },
        { head: "Qtl", cell: (r) => fmtQtl(r.thin.kg) },
      ],
    },
    { title: "Total (Thick + Thin)", cols: qtl("in") },
    {
      title: "Out (total)",
      cols: [
        { head: "Bags", cell: (r) => fmtNum(r.out.bags) },
        { head: "Avg Wt (qtl/bag)", cell: (r) => fmtAvg(r.out.kg, r.out.bags, true) },
        { head: "Qtl", cell: (r) => fmtQtl(r.out.kg) },
      ],
    },
    { title: "Closing", cols: qtl("closing") },
  ],
  LOADING: [
    { title: "Opening", cols: kg("opening") },
    { title: "In (Yard + New Milling)", cols: kg("in") },
    { title: "Consumption", cols: kg("out") },
    { title: "Closing", cols: kg("closing") },
  ],
};

/** /yard, /milling, /loading: one section's day-by-day table, its entries and the Excel download. */
export default function AreaPage({ area }) {
  const meta = AREA_BY_KEY[area];
  const today = useToday();
  const [range, setRange] = useRange();
  const key = `${area}:${range.from}:${range.to}`;
  const table = useLoad(`area:${key}`, () => getArea(area, range));
  const entries = useLoad(`area-entries:${key}`, () => listEntries({ area, from: range.from, to: range.to || today }));
  const [download, setDownload] = useState({ busy: false, error: "" });

  const save = async () => {
    setDownload({ busy: true, error: "" });
    try {
      await downloadExcel({ from: table.data.from, to: table.data.to });
      setDownload({ busy: false, error: "" });
    } catch (err) {
      setDownload({ busy: false, error: err.message || "Could not download." });
    }
  };

  const groups = GROUPS[area];
  const colCount = 1 + groups.reduce((n, g) => n + g.cols.length, 0);
  const days = table.data?.days || [];

  return (
    <>
      <Reveal className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-white/50">Weights in {meta.unit === "qtl" ? "quintals (qtl)" : "kg"}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{meta.label}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`${meta.path}/new`} className="btn-metal">
            + Entry
          </Link>
          <button type="button" onClick={save} disabled={!table.data || download.busy} className="btn-ghost h-10 border border-white/15">
            {download.busy ? "Preparing…" : "Download Excel"}
          </button>
        </div>
      </Reveal>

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
        <div className="glass mt-6 overflow-x-auto">
          <table className={`data-table ${area === "MILL" ? "data-table-tight" : ""}`} data-testid={`area-table-${area}`}>
            <thead>
              <tr>
                <th rowSpan={2}>Date</th>
                {groups.map((g) => (
                  <th key={g.title} colSpan={g.cols.length} className="border-l border-white/10 text-center">{g.title}</th>
                ))}
              </tr>
              <tr>
                {groups.flatMap((g) => g.cols.map((c, i) => (
                  <th key={`${g.title}-${c.head}`} className={`num ${i === 0 ? "border-l border-white/10" : ""}`}>{c.head}</th>
                )))}
              </tr>
            </thead>
            <tbody>
              {days.length === 0 && (
                <tr><td colSpan={colCount} className="text-white/50">No days to show for these dates.</td></tr>
              )}
              {days.map((day) => (
                <tr key={day.date}>
                  <td className="font-mono">{shortDate(day.date)}</td>
                  {groups.flatMap((g) => g.cols.map((c, i) => (
                    <td key={`${g.title}-${c.head}`} className={`num ${i === 0 ? "border-l border-white/10" : ""}`}>{c.cell(day)}</td>
                  )))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {area === "LOADING" && (
        <p className="mt-2 text-xs text-white/40">In is filled automatically: Yard Husk Out + New Milling Out of the same day.</p>
      )}

      <Reveal className="mt-10">
        <h2 className="text-lg font-semibold">Entries · {meta.label}</h2>
        {area === "LOADING" && (
          <p className="mt-1 text-xs text-white/40">Includes the Yard Husk Out and New Milling Out entries that fill In automatically.</p>
        )}
        <EntriesTable result={entries} area={area} showDate onChanged={() => {
          entries.reload();
          table.reload();
        }}
        />
      </Reveal>
    </>
  );
}
