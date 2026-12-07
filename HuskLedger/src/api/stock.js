import { apiRequest } from "./client";

const query = (params) =>
  new URLSearchParams(Object.entries(params).filter(([, value]) => value)).toString();

export const getToday = (date) => apiRequest(`/stock/today?${query({ date })}`);
export const getLedger = (month, location) => apiRequest(`/stock/ledger?${query({ month, location })}`);
export const getMaster = (month) => apiRequest(`/stock/master?${query({ month })}`);

/** params: { date } or { month }, optional { location, kind } */
export const listEntries = (params) => apiRequest(`/entries?${query(params)}`);
export const getEntry = (id) => apiRequest(`/entries/${encodeURIComponent(id)}`);
export const createEntry = (body) => apiRequest("/entries", { method: "POST", body });
export const updateEntry = (id, body) =>
  apiRequest(`/entries/${encodeURIComponent(id)}`, { method: "PATCH", body });
export const deleteEntry = (id) => apiRequest(`/entries/${encodeURIComponent(id)}`, { method: "DELETE" });
