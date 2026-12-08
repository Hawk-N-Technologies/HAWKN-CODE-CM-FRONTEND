// The four stock locations. Keys match the backend (`Location` in apps/stock/models.py).
export const LOCATIONS = [
  { key: "YARD", label: "Yard", mill: false, inLabel: "IN", outLabel: "OUT" },
  { key: "LOADING", label: "Loading Point", mill: false, inLabel: "IN", outLabel: "Consumption" },
  { key: "MILL_THICK", label: "Thick Husk", mill: true, inLabel: "New Milling Stock Details", outLabel: "OUT" },
  { key: "MILL_THIN", label: "Thin Husk", mill: true, inLabel: "New Milling Stock Details", outLabel: "OUT" },
];

export const LOCATION_BY_KEY = Object.fromEntries(LOCATIONS.map((loc) => [loc.key, loc]));

// Fallback for the live preview until /config answers. The server always calculates the saved kg
// from its HL_MILL_BAG_QTL setting, and the form uses that value once loaded.
export const MILL_BAG_QTL = 0.35;

export const kindLabel = (location, kind) => {
  const loc = LOCATION_BY_KEY[location];
  return kind === "IN" ? loc.inLabel : loc.outLabel;
};
