import { apiRequest } from "./client";

const query = (params) =>
  new URLSearchParams(Object.entries(params).filter(([, value]) => value)).toString();

/** { mill_bag_qtl } from the server settings, for the milling preview. */
export const getConfig = () => apiRequest("/config");

export const getToday = (date) => apiRequest(`/stock/today?${query({ date })}`);
export const getLedger = (month, location) => apiRequest(`/stock/ledger?${query({ month, location })}`);
export const getMaster = (month) => apiRequest(`/stock/master?${query({ month })}`);
export const saveReportTime = (date, time) =>
  apiRequest("/stock/report-time", { method: "PUT", body: { date, time } });

/** params: { date } or { month }, optional { location, kind } */
export const listEntries = (params) => apiRequest(`/entries?${query(params)}`);
export const getEntry = (id) => apiRequest(`/entries/${encodeURIComponent(id)}`);
export const createEntry = (body) => apiRequest("/entries", { method: "POST", body });
export const updateEntry = (id, body) =>
  apiRequest(`/entries/${encodeURIComponent(id)}`, { method: "PATCH", body });
export const deleteEntry = (id) => apiRequest(`/entries/${encodeURIComponent(id)}`, { method: "DELETE" });

/** Downloads HuskLedger_YYYY-MM.xlsx (Master, one sheet per location, Entries). */
export async function downloadMonthExcel(month) {
  const file = await apiRequest(`/export/month?${query({ month })}`, { blob: true });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = `HuskLedger_${month}.xlsx`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000); // give the browser time to start the download
}
