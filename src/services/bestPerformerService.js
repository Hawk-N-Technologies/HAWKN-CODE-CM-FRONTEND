import axios from "axios";

/**
 * P10 — Best performer of the month.
 * withCredentials sends the HttpOnly login cookie with every request.
 */
const config = { withCredentials: true };
const BASE = "/api/best-performers";

// All awards, newest month first:
// [{ uuid, month: "2026-11", monthLabel, isCurrentMonth, note, employee: { uuid, name, role, photoUrl } }]
export async function getBestPerformers() {
  const res = await axios.get(BASE, config);
  return res.data.data;
}

// Newest award up to this month, or null
export async function getLatestBestPerformer() {
  const res = await axios.get(`${BASE}/latest`, config);
  return res.data.data;
}

// Admin: staff who can be chosen [{ uuid, name, role }]
export async function getBestPerformerCandidates() {
  const res = await axios.get(`${BASE}/candidates`, config);
  return res.data.data;
}

// Admin: { employeeUuid, month: "YYYY-MM", note } → { message, data }
export async function setBestPerformer(payload) {
  const res = await axios.put(BASE, payload, config);
  return res.data;
}

// Admin
export async function removeBestPerformer(uuid) {
  const res = await axios.delete(`${BASE}/${uuid}`, config);
  return res.data;
}
