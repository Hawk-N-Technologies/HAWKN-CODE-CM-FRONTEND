import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { createEntry, getEntry, updateEntry } from "../api/stock";
import EntryForm from "../components/EntryForm";
import Reveal from "../components/Reveal";
import { LOCATION_BY_KEY, kindLabel } from "../constants/locations";
import { changedFields, emptyForm, formFromEntry, toBody } from "../lib/entryForm";
import { fmtNum, fmtWeight } from "../lib/format";
import { useLoad } from "../lib/useLoad";
import { useToday } from "../lib/useToday";

/** /entries/new?location=YARD&date=2026-12-07   and   /entries/:id/edit (any active HuskLedger user) */
export default function EntryPage() {
  const { id } = useParams();
  const maxDate = useToday();
  return id ? <EditEntry id={id} maxDate={maxDate} /> : <NewEntry maxDate={maxDate} />;
}

function NewEntry({ maxDate }) {
  const [params] = useSearchParams();
  const date = params.get("date");
  const weightUnit = params.get("unit") === "qtl" && params.get("location") === "LOADING" ? "qtl" : "kg";
  const lockLocation = Boolean(params.get("location"));
  const initial = emptyForm(date && date <= maxDate ? date : maxDate, params.get("location") || "YARD");

  const save = async (form) => {
    const saved = await createEntry(toBody(form));
    const loc = LOCATION_BY_KEY[saved.location];
    return {
      reset: true,
      message: `Saved: ${loc.label} ${kindLabel(saved.location, saved.kind)} · ${fmtNum(saved.bags)} bags · ${weightUnit === "qtl" ? `${fmtNum(Number(saved.kg) / 100)} qtl` : fmtWeight(saved.kg, loc.mill)}` ,
    };
  };

  return (
    <Page title="New entry">
      {/* key: a new link (other location/date) starts a fresh form */}
      <EntryForm key={params.toString()} initial={initial} maxDate={maxDate} submitLabel="Save entry" onSubmit={save} weightUnit={weightUnit} lockLocation={lockLocation} />
    </Page>
  );
}

function EditEntry({ id, maxDate }) {
  const navigate = useNavigate();
  const { data: entry, error, loading } = useLoad(`entry:${id}`, () => getEntry(id));

  const save = async (form) => {
    const changes = changedFields(form, entry);
    if (Object.keys(changes).length === 0) return { message: "Nothing changed." };
    const saved = await updateEntry(entry.id, changes);
    navigate(saved.location === "MILL_THICK" || saved.location === "MILL_THIN" ? `/milling-unit?month=${saved.date.slice(0, 7)}` : `/?month=${saved.date.slice(0, 7)}`, { replace: true });
    return null;
  };

  return (
    <Page title={`Edit entry #${id}`}>
      {loading && <p className="text-white/50">Loading…</p>}
      {error && <p role="alert" className="alert-error">{error.message}</p>}
      {entry && (
        <>
          <p className="mb-4 text-sm text-white/50">
            Entered by {entry.created_by}
            {entry.updated_by && ` · last edited by ${entry.updated_by}`}
          </p>
          <EntryForm key={entry.id} initial={formFromEntry(entry)} maxDate={maxDate} submitLabel="Save changes" onSubmit={save} />
        </>
      )}
    </Page>
  );
}

function Page({ title, children }) {
  return (
    <div className="mx-auto max-w-3xl">
      <Reveal className="mb-6 flex items-end justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        <Link to="/" className="btn-ghost inline-flex items-center">
          Back to today
        </Link>
      </Reveal>
      {children}
    </div>
  );
}
