import { LOCATION_BY_KEY } from "../constants/locations";
import { shiftDecimal } from "./format";

// The choices each section's form offers: [location, kind]. The first is the default.
export const SECTION_TYPES = {
  YARD: [
    { location: "YARD", kind: "IN", label: "In (purchase)" },
    { location: "YARD", kind: "OUT", label: "Out" },
  ],
  MILL: [
    { location: "MILL_THICK", kind: "IN", label: "Thick husk produced" },
    { location: "MILL_THIN", kind: "IN", label: "Thin husk produced" },
    { location: "MILL", kind: "OUT", label: "Out (total)" },
  ],
  LOADING: [{ location: "LOADING", kind: "OUT", label: "Consumption" }],
};

/** Thick / thin husk production: bags + loose qtl + B.No (the server works out kg). */
export const isProduction = (location) => location === "MILL_THICK" || location === "MILL_THIN";

/** Blank form for one section. All values are strings, as typed. */
export const emptyForm = (date, area, unit = "kg") => ({
  date,
  location: SECTION_TYPES[area][0].location,
  kind: SECTION_TYPES[area][0].kind,
  bags: "",
  weight: "", // in `unit`
  unit,
  loose_qtl: "",
  batch_no: "",
  note: "",
});

/** Entry from the API -> form values (weight in kg; New Milling Out in qtl, as its table). */
export const formFromEntry = (entry) => {
  const qtl = entry.location === "MILL";
  const kg = isProduction(entry.location) ? "" : String(entry.kg ?? "");
  return {
    date: entry.date,
    location: entry.location,
    kind: entry.kind,
    bags: String(entry.bags ?? ""),
    weight: qtl ? shiftDecimal(kg, -2) : kg,
    unit: qtl ? "qtl" : "kg",
    loose_qtl: entry.loose_qtl == null ? "" : String(entry.loose_qtl),
    batch_no: entry.batch_no || "",
    note: entry.note || "",
  };
};

/**
 * Form values -> request body, with only the fields this type uses. The weight goes as
 * typed (text) under `kg` or `qtl`; the server turns qtl into kg exactly. No float maths here.
 */
export function toBody(form) {
  const body = {
    date: form.date,
    location: form.location,
    kind: form.kind,
    bags: form.bags === "" ? 0 : Number(form.bags),
    note: form.note.trim(),
  };
  if (isProduction(form.location)) {
    body.loose_qtl = form.loose_qtl === "" ? "0" : form.loose_qtl;
    body.batch_no = form.batch_no.trim();
  } else {
    if (form.weight.trim() !== "") body[form.unit] = form.weight.trim(); // none -> server: "Enter the weight in kg or qtl."
    body.loose_qtl = null;
    body.batch_no = "";
  }
  return body;
}

/** The typed weight in kg as exact text ("10.8" qtl -> "1080"), for comparing. */
const weightKg = (form) => (form.unit === "qtl" ? shiftDecimal(form.weight, 2) : shiftDecimal(form.weight, 0));

/**
 * For an edit: only the fields that differ from the saved entry. Milling bags and
 * loose qtl are sent only when changed, so the server keeps the saved kg otherwise;
 * the weight is sent only when its kg value changed (not when only the unit was switched).
 */
export function changedFields(form, entry) {
  const next = toBody(form);
  const saved = formFromEntry(entry);
  const before = toBody(saved);
  const out = {};
  for (const [field, value] of Object.entries(next)) {
    if (field === "kg" || field === "qtl") continue;
    if (JSON.stringify(value) !== JSON.stringify(before[field])) out[field] = value;
  }
  const typesChanged = form.location !== entry.location;
  if (!isProduction(form.location) && (typesChanged || weightKg(form) !== weightKg(saved))) {
    out[form.unit] = form.weight.trim();
    if (out[form.unit] === "") delete out[form.unit];
  }
  return out;
}

/** ApiError.errors [{field, message}] -> {field: "all messages for that field"}. */
export function fieldErrors(err) {
  const out = {};
  for (const { field, message } of err?.errors || []) {
    out[field] = out[field] ? `${out[field]} ${message}` : message;
  }
  return out;
}

export const sectionOf = (location) => LOCATION_BY_KEY[location]?.area;
