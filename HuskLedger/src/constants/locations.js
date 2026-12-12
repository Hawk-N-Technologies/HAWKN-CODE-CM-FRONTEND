// Entry locations. Keys match the backend (`Location` in apps/stock/models.py).
// qtl: shown in quintals (New Milling); otherwise kg.
export const LOCATIONS = [
  { key: "YARD", label: "Yard", area: "YARD", qtl: false },
  { key: "MILL_THICK", label: "Thick Husk", area: "MILL", qtl: true },
  { key: "MILL_THIN", label: "Thin Husk", area: "MILL", qtl: true },
  { key: "MILL", label: "New Milling", area: "MILL", qtl: true },
  { key: "LOADING", label: "Husk Loading Area", area: "LOADING", qtl: false },
];

export const LOCATION_BY_KEY = Object.fromEntries(LOCATIONS.map((loc) => [loc.key, loc]));

// The three areas (sections). path = its page; new = its entry page.
export const AREAS = [
  { key: "YARD", label: "Yard Husk Stock", short: "Yard Husk", path: "/yard", unit: "kg" },
  { key: "MILL", label: "New Milling Husk Stock", short: "New Milling", path: "/milling", unit: "qtl" },
  { key: "LOADING", label: "Husk Loading Area", short: "Loading Area", path: "/loading", unit: "kg" },
];

export const AREA_BY_KEY = Object.fromEntries(AREAS.map((a) => [a.key, a]));

// Type words per location; "(before P8)" = types saved before the P8 layout, no longer accepted.
const KIND_LABELS = {
  YARD: { IN: "In (purchase)", OUT: "Out" },
  MILL_THICK: { IN: "Produced", OUT: "Out (before P8)" },
  MILL_THIN: { IN: "Produced", OUT: "Out (before P8)" },
  MILL: { OUT: "Out" },
  LOADING: { IN: "In (before P8)", OUT: "Consumption" },
};

export const kindLabel = (location, kind) => KIND_LABELS[location]?.[kind] ?? kind;

/** Entry types that the P8 forms can edit (others can still be deleted). */
export const isEditable = (location, kind) =>
  (location === "YARD") || (location === "MILL" && kind === "OUT") || (location === "LOADING" && kind === "OUT") ||
  ((location === "MILL_THICK" || location === "MILL_THIN") && kind === "IN");

// Fallback for the live preview until /config answers. The server always calculates the saved kg
// from its HL_MILL_BAG_QTL setting, and the form uses that value once loaded.
export const MILL_BAG_QTL = 0.35;
