import { useState } from "react";
import { getConfig } from "../api/stock";
import { MILL_BAG_QTL } from "../constants/locations";
import { SECTION_TYPES, emptyForm, fieldErrors, isProduction } from "../lib/entryForm";
import { fmtAvg, fmtNum, millQtl, shiftDecimal } from "../lib/format";
import { useLoad } from "../lib/useLoad";

const stopWheel = (e) => e.currentTarget.blur(); // scrolling must never change a number

/**
 * Entry form for one section (area):
 *   Yard:        In (purchase) / Out  - bags + weight (kg or qtl)
 *   New Milling: Thick / Thin husk produced - bags + loose qtl + B.No (kg worked out by the server)
 *                Out (total)        - bags + actual weight (kg or qtl)
 *   Loading:     Consumption        - bags + weight (kg or qtl)
 * onSubmit(form) must return a promise; a rejected ApiError is shown on the form.
 */
export default function EntryForm({ area, initial, maxDate, submitLabel, onSubmit }) {
  const [form, setForm] = useState(() => initial || emptyForm(maxDate, area));
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState(null); // {tone, text}
  const [saving, setSaving] = useState(false);
  const config = useLoad("config", getConfig);
  const bagQtl = config.data?.mill_bag_qtl ?? MILL_BAG_QTL; // server setting once loaded

  const types = SECTION_TYPES[area];
  const production = isProduction(form.location);
  const clear = (...fields) => setErrors((prev) => {
    const next = { ...prev };
    fields.forEach((f) => delete next[f]);
    return next;
  });
  const set = (field) => (e) => {
    const { value } = e.target;
    setForm((prev) => ({ ...prev, [field]: value }));
    clear(field, ...(field === "weight" ? ["kg", "qtl"] : []));
  };
  const chooseType = (t) => {
    setForm((prev) => ({ ...prev, location: t.location, kind: t.kind }));
    clear("location", "kind", "kg", "qtl", "loose_qtl", "batch_no", "bags");
  };
  // Switching kg <-> qtl keeps the same weight: the typed number's decimal point moves exactly.
  const chooseUnit = (unit) => setForm((prev) => (prev.unit === unit ? prev : {
    ...prev,
    unit,
    weight: prev.weight.trim() === "" ? "" : shiftDecimal(prev.weight, unit === "qtl" ? -2 : 2),
  }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setMessage(null);
    try {
      const result = await onSubmit(form);
      setMessage(result?.message ? { tone: "ok", text: result.message } : null);
      if (result?.reset) {
        setForm((prev) => ({ ...emptyForm(prev.date, area, prev.unit), location: prev.location, kind: prev.kind }));
      }
    } catch (err) {
      const byField = fieldErrors(err);
      setErrors(byField);
      setMessage({ tone: "error", text: byField.non_field_errors || err.message || "Could not save." });
    } finally {
      setSaving(false);
    }
  };

  const qtl = millQtl(form.bags, form.loose_qtl, bagQtl);
  const weightKg = form.unit === "qtl" ? shiftDecimal(form.weight, 2) : form.weight;

  return (
    <form onSubmit={handleSubmit} noValidate className="glass space-y-6 p-5 sm:p-8">
      <div className={types.length > 1 ? "grid gap-4 sm:grid-cols-[minmax(0,12rem)_1fr]" : "grid gap-4 sm:grid-cols-2"}>
        <label className="block text-sm text-white/70">
          Date
          <input type="date" required max={maxDate} value={form.date} onChange={set("date")} className="field mt-1 text-base font-medium tabular-nums" />
          <FieldError text={errors.date} />
        </label>
        <fieldset>
          <legend className="text-sm text-white/70">Type</legend>
          <div className={`mt-1 grid gap-2 ${types.length === 3 ? "grid-cols-1 sm:grid-cols-3" : types.length === 2 ? "grid-cols-2" : "grid-cols-1"}`}>
            {types.map((t) => (
              <Choice key={t.location + t.kind} name="type" checked={form.location === t.location && form.kind === t.kind} onChange={() => chooseType(t)}>
                {t.label}
              </Choice>
            ))}
          </div>
          <FieldError text={errors.kind || errors.location} />
        </fieldset>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block text-sm text-white/70">
          No. of Bags
          <input type="number" inputMode="numeric" min="0" step="1" value={form.bags} onChange={set("bags")} onWheel={stopWheel} className="field mt-1 text-base font-semibold font-mono tabular-nums" />
          <FieldError text={errors.bags} />
        </label>

        {production ? (
          <>
            <label className="block text-sm text-white/70">
              Loose Qty (qtl)
              <input type="number" inputMode="decimal" min="0" step="0.01" value={form.loose_qtl} onChange={set("loose_qtl")} onWheel={stopWheel} className="field mt-1 text-base font-semibold font-mono tabular-nums" />
              <FieldError text={errors.loose_qtl} />
            </label>
            <label className="block text-sm text-white/70">
              B.No<span className="text-husk"> *</span>
              <input maxLength={32} value={form.batch_no} onChange={set("batch_no")} placeholder="B 2238" className="field mt-1" />
              <FieldError text={errors.batch_no} />
            </label>
          </>
        ) : (
          <div className="sm:col-span-2">
            <div className="flex items-center justify-between gap-2 text-sm text-white/70">
              <label htmlFor="weight">Weight ({form.unit === "qtl" ? "qtl" : "kg"})</label>
              <div role="group" aria-label="Weight unit" className="flex gap-1">
                {["kg", "qtl"].map((u) => (
                  <button key={u} type="button" aria-pressed={form.unit === u} onClick={() => chooseUnit(u)} className={`tab h-7 px-3 ${form.unit === u ? "tab-on" : ""}`}>
                    {u}
                  </button>
                ))}
              </div>
            </div>
            <input
              id="weight"
              type="number"
              inputMode="decimal"
              min="0"
              step={form.unit === "qtl" ? "0.0001" : "0.01"}
              value={form.weight}
              onChange={set("weight")}
              onWheel={stopWheel}
              className="field mt-1 text-base font-semibold font-mono tabular-nums"
            />
            <FieldError text={errors.kg || errors.qtl} />
            {weightKg !== "" && (
              <p className="mt-1 font-mono text-xs text-white/50 tabular-nums" aria-live="polite">
                {form.unit === "qtl" && `= ${fmtNum(weightKg)} kg · `}
                Avg Wt: {fmtAvg(weightKg, form.bags, form.location === "MILL")} {form.location === "MILL" ? "qtl" : "kg"}/bag
              </p>
            )}
          </div>
        )}
      </div>

      {production && (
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
