import { useState } from "react";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { createEntry, getEntry, updateEntry } from "../api/stock";
import EntryForm from "../components/EntryForm";
import Reveal from "../components/Reveal";
import { AREAS, AREA_BY_KEY, LOCATION_BY_KEY, isEditable, kindLabel } from "../constants/locations";
import { changedFields, emptyForm, fieldErrors, formFromEntry, sectionOf, toBody } from "../lib/entryForm";
import { fmtNum, fmtQtl, fmtWeight, shortDate } from "../lib/format";
import { useLoad } from "../lib/useLoad";
import { useToday } from "../lib/useToday";

/** /yard/new, /milling/new, /loading/new  (?date=2026-12-07 optional) */
export function NewEntryPage({ area }) {
  const maxDate = useToday();
  const [params] = useSearchParams();
  const meta = AREA_BY_KEY[area];
  const date = params.get("date");
  const initial = emptyForm(date && date <= maxDate ? date : maxDate, area, area === "MILL" ? "qtl" : "kg");

  const save = async (form) => {
    const saved = await createEntry(toBody(form));
    const loc = LOCATION_BY_KEY[saved.location];
    // New Milling in qtl (= kg); Yard / Loading in kg, plus the qtl typed if the qtl switch was used
    const weight = loc.qtl
      ? `${fmtQtl(saved.kg)} qtl = ${fmtNum(saved.kg)} kg`
      : `${fmtNum(saved.kg)} kg${form.unit === "qtl" ? ` (${fmtQtl(saved.kg)} qtl)` : ""}`;
    const type = `${loc.area === "MILL" && loc.key !== "MILL" ? `${loc.label} ` : ""}${kindLabel(saved.location, saved.kind)}`;
    return { reset: true, message: `Saved ${shortDate(saved.date)}: ${type} · ${fmtNum(saved.bags)} bags · ${weight}` };
  };

  return (
    <Page title={`New entry · ${meta.label}`} back={meta.path}>
      <nav aria-label="Entry section" className="mb-5 grid grid-cols-3 gap-2">
        {AREAS.map((a) => (
          <Link
            key={a.key}
            to={`${a.path}/new${date ? `?date=${date}` : ""}`}
            aria-current={a.key === area ? "page" : undefined}
            className={`tab inline-flex items-center justify-center px-2 text-center leading-tight ${a.key === area ? "tab-on" : ""}`}
          >
            {a.short}
          </Link>
        ))}
      </nav>
      {/* key: another section or date starts a fresh form */}
      <EntryForm key={`${area}:${params.toString()}`} area={area} initial={initial} maxDate={maxDate} submitLabel="Save entry" onSubmit={save} />
    </Page>
  );
}

/** Old address /entries/new?location=YARD&date= -> the section's entry page. */
export function OldNewEntryRedirect() {
  const [params] = useSearchParams();
  const area = AREA_BY_KEY[sectionOf((params.get("location") || "").toUpperCase())] || AREAS[0];
  const date = params.get("date");
  return <Navigate to={`${area.path}/new${date ? `?date=${date}` : ""}`} replace />;
}

/** /entries/:id/edit (any active HuskLedger user) */
export function EditEntryPage() {
  const { id } = useParams();
  const maxDate = useToday();
  const navigate = useNavigate();
  const { data: entry, error, loading } = useLoad(`entry:${id}`, () => getEntry(id));
  const area = entry && AREA_BY_KEY[sectionOf(entry.location)];

  const save = async (changes) => {
    if (Object.keys(changes).length === 0) return { message: "Nothing changed." };
    const saved = await updateEntry(entry.id, changes);
    navigate(`${AREA_BY_KEY[sectionOf(saved.location)].path}?to=${saved.date}`, { replace: true });
    return null;
  };

  return (
    <Page title={`Edit entry #${id}`} back={area?.path || "/"}>
      {loading && <p className="text-white/50">Loading…</p>}
      {error && <p role="alert" className="alert-error">{error.message}</p>}
      {entry && (
        <>
          <p className="mb-4 text-sm text-white/50">
            {area.label} · entered by {entry.created_by}
            {entry.updated_by && ` · last edited by ${entry.updated_by}`}
          </p>
          {isEditable(entry.location, entry.kind) ? (
            <EntryForm key={entry.id} area={area.key} initial={formFromEntry(entry)} maxDate={maxDate} submitLabel="Save changes" onSubmit={(form) => save(changedFields(form, entry))} />
          ) : (
            <OldTypeForm entry={entry} maxDate={maxDate} onSubmit={save} />
          )}
        </>
      )}
    </Page>
  );
}

/**
 * Entry types from before P8 (Loading In typed by hand, Thick / Thin husk Out). They still count
 * in the stock; only their date and note can be changed. To change the numbers: delete and re-enter.
 */
function OldTypeForm({ entry, maxDate, onSubmit }) {
  const [form, setForm] = useState({ date: entry.date, note: entry.note || "" });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null); // {tone, text}
  const loc = LOCATION_BY_KEY[entry.location];

  const submit = async (e) => {
    e.preventDefault();
    const changes = {};
    if (form.date !== entry.date) changes.date = form.date;
    if (form.note.trim() !== (entry.note || "")) changes.note = form.note.trim();
    setSaving(true);
    setErrors({});
    setMessage(null);
    try {
      const result = await onSubmit(changes);
      if (result?.message) setMessage({ tone: "ok", text: result.message });
    } catch (err) {
      setErrors(fieldErrors(err));
      setMessage({ tone: "error", text: err.message || "Could not save." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="glass space-y-5 p-5 sm:p-8">
      <p className="alert-warn">
        {loc.label} · {kindLabel(entry.location, entry.kind)} · {fmtNum(entry.bags)} bags · {fmtWeight(entry.kg, loc.qtl)}.
        This type was saved before the new layout and still counts in the stock.
        Its date and note can be changed here; to change the numbers, delete it and enter it again in the right section.
      </p>
      <label className="block text-sm text-white/70">
        Date
        <input type="date" max={maxDate} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="field mt-1" />
        {errors.date && <span className="mt-1 block text-xs text-red-300">{errors.date}</span>}
      </label>
      <label className="block text-sm text-white/70">
        Note <span className="text-white/40">(optional)</span>
        <input maxLength={200} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className="field mt-1" />
        {errors.note && <span className="mt-1 block text-xs text-red-300">{errors.note}</span>}
      </label>
      {message && (
        <p role={message.tone === "error" ? "alert" : "status"} className={message.tone === "error" ? "alert-error" : "alert-ok"}>
          {message.text}
        </p>
      )}
      <button type="submit" disabled={saving} className="btn-metal w-full sm:w-auto sm:min-w-48">
        {saving ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}

function Page({ title, back, children }) {
  return (
    <div className="mx-auto max-w-3xl">
      <Reveal className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        <Link to={back} className="btn-ghost inline-flex items-center">
          Back
        </Link>
      </Reveal>
      {children}
    </div>
  );
}
