import { LOCATION_BY_KEY } from "../constants/locations";

/** Blank form. All values are strings, as typed. */
export const emptyForm = (date, location = "YARD") => ({
  date,
  location: LOCATION_BY_KEY[location] ? location : "YARD",
  kind: "IN",
  bags: "",
  kg: "",
  loose_qtl: "",
  batch_no: "",
  note: "",
});

/** Entry from the API -> form values. */
export const formFromEntry = (entry) => ({
  date: entry.date,
  location: entry.location,
  kind: entry.kind,
  bags: String(entry.bags ?? ""),
  kg: LOCATION_BY_KEY[entry.location].mill ? "" : String(entry.kg ?? ""),
  loose_qtl: entry.loose_qtl == null ? "" : String(entry.loose_qtl),
  batch_no: entry.batch_no || "",
  note: entry.note || "",
});

/** Form values -> request body, with only the fields this location uses. */
export function toBody(form) {
  const body = {
    date: form.date,
    location: form.location,
    kind: form.kind,
    bags: form.bags === "" ? 0 : Number(form.bags),
    note: form.note.trim(),
  };
  if (LOCATION_BY_KEY[form.location].mill) {
    body.loose_qtl = form.loose_qtl === "" ? "0" : form.loose_qtl;
    body.batch_no = form.batch_no.trim();
  } else {
    body.kg = form.kg; // "" -> server says "Enter the weight in kg."
    body.loose_qtl = null;
    body.batch_no = "";
  }
  return body;
}

/**
 * For an edit: only the fields that differ from the saved entry. Milling bags and
 * loose qtl are sent only when changed, so the server keeps the saved kg otherwise.
 */
export function changedFields(form, entry) {
  const next = toBody(form);
  const before = toBody(formFromEntry(entry));
  return Object.fromEntries(
    Object.entries(next).filter(([field, value]) => JSON.stringify(value) !== JSON.stringify(before[field])),
  );
}

/** ApiError.errors [{field, message}] -> {field: "all messages for that field"}. */
export function fieldErrors(err) {
  const out = {};
  for (const { field, message } of err?.errors || []) {
    out[field] = out[field] ? `${out[field]} ${message}` : message;
  }
  return out;
}
