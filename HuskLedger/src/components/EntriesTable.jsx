import { useState } from "react";
import { Link } from "react-router-dom";
import { deleteEntry } from "../api/stock";
import { ROLES } from "../auth/roles";
import { useAuth } from "../auth/useAuth";
import { LOCATION_BY_KEY, kindLabel } from "../constants/locations";
import { fmtNum, fmtWeight, shortDate } from "../lib/format";

/**
 * Entries list. Admins get Edit and a two-step Delete.
 * result: { data, error, loading } from useLoad; onChanged() runs after a delete.
 */
export default function EntriesTable({ result, showLocation = false, showDate = false, onChanged }) {
  const { user } = useAuth();
  const isAdmin = user?.role === ROLES.ADMIN;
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
      <div className="glass mt-3 overflow-x-auto" data-lenis-prevent>
        <table className="data-table">
          <thead>
            <tr>
              {showDate && <th>Date</th>}
              {showLocation && <th>Location</th>}
              <th>Type</th>
              <th className="num">Bags</th>
              <th className="num">Weight</th>
              <th>Batch</th>
              <th>Note</th>
              <th>By</th>
              {isAdmin && <th aria-label="Actions" />}
            </tr>
          </thead>
          <tbody>
            {result.data.map((e) => {
              const loc = LOCATION_BY_KEY[e.location];
              return (
                <tr key={e.id}>
                  {showDate && <td className="font-mono">{shortDate(e.date)}</td>}
                  {showLocation && <td>{loc.label}</td>}
                  <td>
                    <span className={e.kind === "IN" ? "pill-in" : "pill-out"}>{kindLabel(e.location, e.kind)}</span>
                  </td>
                  <td className="num">{fmtNum(e.bags)}</td>
                  <td className="num">{fmtWeight(e.kg, loc.mill)}</td>
                  <td>{e.batch_no || "—"}</td>
                  <td className="max-w-48 truncate" title={e.note}>{e.note || "—"}</td>
                  <td className="text-white/60">{e.updated_by ? `${e.created_by} → ${e.updated_by}` : e.created_by}</td>
                  {isAdmin && (
                    <td className="whitespace-nowrap text-right">
                      {confirmId === e.id ? (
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
