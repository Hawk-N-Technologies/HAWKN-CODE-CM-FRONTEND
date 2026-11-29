import axios from "axios";

/**
 * P9 — a project lead ticks their own project's internal statuses.
 * withCredentials sends the HttpOnly login cookie with every request.
 */
const config = { withCredentials: true };
const BASE = "/api/project-lead/statuses";

// → { internal: { items, total, done, percent, current } }
export async function getLeadStatuses(projectUuid) {
  const res = await axios.get(`${BASE}/${projectUuid}`, config);
  return res.data.data;
}

// → { internal: ... } fresh
export async function setLeadStatusDone(projectUuid, statusUuid, isDone) {
  const res = await axios.patch(`${BASE}/${projectUuid}/${statusUuid}`, { isDone }, config);
  return res.data;
}
