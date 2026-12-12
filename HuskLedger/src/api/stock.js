import { apiRequest } from "./client";

const query = (params) =>
  new URLSearchParams(Object.entries(params).filter(([, value]) => value)).toString();

/** { mill_bag_qtl } from the server settings, for the milling preview. */
export const getConfig = () => apiRequest("/config");

/** {date, areas: [{area, label, opening, in, out, closing, ...}], total_closing} */
export const getToday = (date) => apiRequest(`/stock/today?${query({ date })}`);

/** One area's day-by-day table. range: {from, to}; both optional (server: 1st of the month .. today). */
export const getArea = (area, range) => apiRequest(`/stock/area?${query({ area, ...range })}`);

/** Closing stock per area per day, + `combined` when more than one area is asked. */
export const getReport = (areas, range) => apiRequest(`/stock/report?${query({ areas: areas.join(","), ...range })}`);

/** params: { date } or { from, to }, optional { area, location, kind } */
export const listEntries = (params) => apiRequest(`/entries?${query(params)}`);
export const getEntry = (id) => apiRequest(`/entries/${encodeURIComponent(id)}`);
export const createEntry = (body) => apiRequest("/entries", { method: "POST", body });
export const updateEntry = (id, body) =>
  apiRequest(`/entries/${encodeURIComponent(id)}`, { method: "PATCH", body });
export const deleteEntry = (id) => apiRequest(`/entries/${encodeURIComponent(id)}`, { method: "DELETE" });

/** Downloads HuskLedger_<from>_to_<to>.xlsx (3 area sheets, Report, Entries). range: {from, to} as shown. */
export async function downloadExcel(range) {
  const file = await apiRequest(`/export?${query(range)}`, { blob: true });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = `HuskLedger_${range.from}_to_${range.to}.xlsx`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000); // give the browser time to start the download
}
