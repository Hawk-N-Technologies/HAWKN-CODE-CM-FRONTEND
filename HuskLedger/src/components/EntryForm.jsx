import { useState } from "react";
import { getConfig } from "../api/stock";
import { LOCATIONS, LOCATION_BY_KEY, MILL_BAG_QTL } from "../constants/locations";
import { fmtNum, millQtl } from "../lib/format";
import { emptyForm, fieldErrors } from "../lib/entryForm";
import { useLoad } from "../lib/useLoad";

const stopWheel = (e) => e.currentTarget.blur(); // scrolling must never change a number

/**
 * One form for all four locations. Yard / Loading: bags + kg.
 * Thick / Thin husk: bags + loose qtl (+ B.No); the server calculates kg.
 * onSubmit(form) must return a promise; a rejected ApiError is shown on the form.
 */
export default function EntryForm({ initial, maxDate, submitLabel, onSubmit, weightUnit = "kg", lockLocation = false }) {
  const [form, setForm] = useState(() => initial || emptyForm(maxDate));
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null); // {tone, text}
  const [saving, setSaving] = useState(false);
  const config = useLoad("config", getConfig);
  const bagQtl = config.data?.mill_bag_qtl ?? MILL_BAG_QTL; // server setting once loaded

  const loc = LOCATION_BY_KEY[form.location];
  const set = (field) => (e) => setForm((prev) => ({ ...prev, [field]: e.target.value }));
  const choose = (field, value) => setForm((prev) => {
    if (field === "location" && LOCATION_BY_KEY[value]?.mill) return { ...prev, location: value, kind: "IN" };
    return { ...prev, [field]: value };
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setMessage(null);
    try {
      const result = await onSubmit(form);
      setMessage(result?.message ? { tone: "ok", text: result.message } : null);
      if (result?.reset) setForm((prev) => ({ ...emptyForm(prev.date), location: prev.location, kind: prev.kind }));
    } catch (err) {
      const byField = fieldErrors(err);
      setErrors(byField);
      setMessage({ tone: "error", text: byField.non_field_errors || err.message || "Could not save." });
    } finally {
      setSaving(false);
    }
  };

  const qtl = millQtl(form.bags, form.loose_qtl, bagQtl);

  return (
    <form onSubmit={handleSubmit} noValidate className="glass space-y-6 p-6 sm:p-8">
      <fieldset>
        <legend className="text-sm text-white/60">{loc.mill ? "New Milling Stock Details" : "Location"}</legend>
        {lockLocation ? (
          <p className="mt-2 text-base font-semibold text-white">{loc.label}</p>
        ) : (
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {LOCATIONS.map((l) => (
              <Choice key={l.key} name="location" checked={form.location === l.key} onChange={() => choose("location", l.key)}>
                {l.label}
              </Choice>
            ))}
          </div>
        )}
        <FieldError text={errors.location} />
      </fieldset>

      <div className={loc.mill ? "grid gap-4" : "grid gap-4 sm:grid-cols-2"}>
        <label className="block text-sm text-white/70">
          Date
          <input type="date" required max={maxDate} value={form.date} onChange={set("date")} className="field mt-1 text-base font-medium tabular-nums" />
          <FieldError text={errors.date} />
        </label>
        {!loc.mill && (
          <fieldset>
            <legend className="text-sm text-white/70">Type</legend>
            <div className="mt-1 grid grid-cols-2 gap-2">
              <Choice name="kind" checked={form.kind === "IN"} onChange={() => choose("kind", "IN")}>
                {loc.inLabel}
              </Choice>
              <Choice name="kind" checked={form.kind === "OUT"} onChange={() => choose("kind", "OUT")}>
                {loc.outLabel}
              </Choice>
            </div>
            <FieldError text={errors.kind} />
          </fieldset>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block text-sm text-white/70">
          No. of Bags
          <input type="number" inputMode="numeric" min="0" step="1" value={form.bags} onChange={set("bags")} onWheel={stopWheel} className="field mt-1 text-base font-semibold font-mono tabular-nums" />
          <FieldError text={errors.bags} />
        </label>

        {loc.mill ? (
          <>
            <label className="block text-sm text-white/70">
              Loose Qty (qtl)
              <input type="number" inputMode="decimal" min="0" step="0.01" value={form.loose_qtl} onChange={set("loose_qtl")} onWheel={stopWheel} className="field mt-1 text-base font-semibold font-mono tabular-nums" />
              <FieldError text={errors.loose_qtl} />
            </label>
            <label className="block text-sm text-white/70">
              B.No{form.kind === "IN" && <span className="text-husk"> *</span>}
              <input maxLength={32} value={form.batch_no} onChange={set("batch_no")} placeholder="B 2238" className="field mt-1" />
              <FieldError text={errors.batch_no} />
            </label>
          </>
        ) : (
          <label className="block text-sm text-white/70 sm:col-span-2">
            {weightUnit === "qtl" ? "Qtl" : "Husk Stock (In Kgs)"}
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              value={weightUnit === "qtl" && form.kg !== "" ? String(Number(form.kg) / 100) : form.kg}
              onChange={(e) => setForm((prev) => ({
                ...prev,
                kg: weightUnit === "qtl" && e.target.value !== "" ? String(Number(e.target.value) * 100) : e.target.value,
              }))}
              onWheel={stopWheel}
              className="field mt-1 font-mono"
            />
            <FieldError text={errors.kg} />
          </label>
        )}
      </div>

      {loc.mill && (
        <p className="font-mono text-base font-semibold text-white/90 tabular-nums" aria-live="polite">
          Qtl: {fmtNum(qtl)} · {fmtNum(qtl * 100)} kg <span className="font-sans text-sm font-normal text-white/50">({fmtNum(bagQtl)} qtl per bag)</span>
          <FieldError text={errors.kg} />
        </p>
      )}

      <label className="block text-sm text-white/70">
        Note <span className="text-white/40">(optional)</span>
        <input maxLength={200} value={form.note} onChange={set("note")} className="field mt-1" />
        <FieldError text={errors.note} />
      </label>

      {message && (
        <p role={message.tone === "error" ? "alert" : "status"} className={message.tone === "error" ? "alert-error" : "alert-ok"}>
          {message.text}
        </p>
      )}

      <button type="submit" disabled={saving} className="btn-metal w-full sm:w-auto sm:min-w-48">
        {saving ? "Saving…" : submitLabel}
      </button>
    </form>
  );
}

function Choice({ name, checked, onChange, children }) {
  return (
    <label className={`choice ${checked ? "choice-on" : ""}`}>
      <input type="radio" name={name} checked={checked} onChange={onChange} className="sr-only" />
      {children}
    </label>
  );
}

function FieldError({ text }) {
  return text ? <span className="mt-1 block text-xs text-red-300">{text}</span> : null;
}
