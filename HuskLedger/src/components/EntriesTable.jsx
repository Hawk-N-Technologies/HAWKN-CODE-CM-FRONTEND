import { useState } from "react";
import { Link } from "react-router-dom";
import { deleteEntry } from "../api/stock";
import { AREA_BY_KEY, LOCATION_BY_KEY, kindLabel } from "../constants/locations";
import { fmtNum, fmtWeight, shortDate } from "../lib/format";

/**
 * Entries list. Both active HuskLedger roles can edit and delete entries.
 * result: { data, error, loading } from useLoad; onChanged() runs after a delete.
 * area="LOADING": the list also holds the Yard / New Milling Out entries that fill the Loading Area In
 * automatically; they show as "Auto In" in kg and are edited or deleted in their own section.
 */
export default function EntriesTable({ result, area, showLocation = false, showDate = false, onChanged }) {
  const canManageEntries = true;
  const [confirmId, setConfirmId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const remove = async (id) => {
    setBusy(true);
    setError("");
    try {
      await deleteEntry(id);
      setConfirmId(null);
      onChanged?.();
    } catch (err) {
      setError(err.message || "Could not delete.");
    } finally {
      setBusy(false);
    }
  };

  if (result.loading) return <p className="mt-3 text-sm text-white/50">Loading…</p>;
  if (result.error) return <p role="alert" className="alert-error mt-3">{result.error.message}</p>;
  if (!result.data?.length) return <p className="mt-3 text-sm text-white/50">No entries yet.</p>;

  return (
    <>
      {error && <p role="alert" className="alert-error mt-3">{error}</p>}
      <div className="glass mt-3 overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              {showDate && <th>Date</th>}
              {showLocation && <th>Section</th>}
              <th>Type</th>
              <th className="num">Bags</th>
              <th className="num">Weight</th>
              <th>Batch</th>
              <th>Note</th>
              <th>By</th>
              {canManageEntries && <th aria-label="Actions" />}
            </tr>
          </thead>
          <tbody>
            {result.data.map((e) => {
              const loc = LOCATION_BY_KEY[e.location];
              const auto = area === "LOADING" && loc.area !== "LOADING"; // an Out that fills Loading In
              const from = AREA_BY_KEY[loc.area];
              return (
                <tr key={e.id}>
                  {showDate && <td className="font-mono">{shortDate(e.date)}</td>}
                  {showLocation && <td>{AREA_BY_KEY[loc.area].label}</td>}
                  <td>
                    {auto ? (
                      <span className="pill-in" title={`${from.label} Out, added to Husk Loading Area In automatically`}>
                        Auto In · from {from.short} Out
                      </span>
                    ) : (
                      <span className={e.kind === "IN" ? "pill-in" : "pill-out"}>
                        {loc.area === "MILL" && e.location !== "MILL" ? `${loc.label} · ` : ""}{kindLabel(e.location, e.kind)}
                      </span>
                    )}
                  </td>
                  <td className="num">{fmtNum(e.bags)}</td>
                  <td className="num">{fmtWeight(e.kg, loc.qtl && !auto)}</td>
                  <td>{e.batch_no || "—"}</td>
                  <td className="max-w-48 truncate" title={e.note}>{e.note || "—"}</td>
                  <td className="text-white/60">{e.updated_by ? `${e.created_by} → ${e.updated_by}` : e.created_by}</td>
                  {canManageEntries && (
                    <td className="whitespace-nowrap text-right">
                      {auto ? (
                        <Link to={`/entries/${e.id}/edit`} className="btn-ghost inline-flex items-center" title={`Opens this ${from.label} entry (delete it on the ${from.label} page)`}>
                          Edit in {from.short}
                        </Link>
                      ) : confirmId === e.id ? (
                        <>
                          <button type="button" disabled={busy} onClick={() => remove(e.id)} className="btn-danger">
                            {busy ? "Deleting…" : "Confirm delete"}
                          </button>
                          <button type="button" onClick={() => setConfirmId(null)} className="btn-ghost ml-2">
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <Link to={`/entries/${e.id}/edit`} className="btn-ghost inline-flex items-center">
                            Edit
                          </Link>
                          <button type="button" onClick={() => setConfirmId(e.id)} className="btn-ghost ml-2">
                            Delete
                          </button>
                        </>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
