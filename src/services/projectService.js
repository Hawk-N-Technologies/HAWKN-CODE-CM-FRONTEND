import axios from "axios";

/**
 * Admin → Project Management API calls.
 * withCredentials sends the HttpOnly login cookie with every request.
 */
const BASE = "/api/admin/projects";
const config = { withCredentials: true };

// Dropdown data for the form: { clients, projectLeads, projectTypes }
export async function getProjectOptions() {
  const res = await axios.get(`${BASE}/options`, config);
  return res.data.data;
}

/**
 * Fetch projects with optional query parameters.
 * Example: /api/admin/projects?page=1&limit=10&search=test
 */
export async function getProjects({
  page = 1,
  limit = 10,
  search = "",
  status = "",
  sortBy = "createdAt",
  sortOrder = "desc",
} = {}) {
  const res = await axios.get(BASE, {
    ...config,
    params: {
      page,
      limit,
      ...(search && { search }),
      ...(status && { status }),
      sortBy,
      sortOrder,
    },
  });

  return res.data.data;
}
// FormData: the endpoint also takes an optional BRD file
export async function createProject(formData) {
  const res = await axios.post(BASE, formData, {
    ...config,
    transformRequest: [(data) => data],
  });

  return res.data;
}

// Add a project type from the form → { message, data: { uuid, name } }
// (same name in any case returns the existing type)
export async function addProjectType(name) {
  const res = await axios.post(`${BASE}/types`, { name }, config);
  return res.data;
}

// Edit sends every field again (same shape as create)
export async function updateProject(uuid, payload) {
  const res = await axios.put(`${BASE}/${uuid}`, payload, config);
  return res.data;
}

// Only Planning / Cancelled projects can be deleted
// One project with its client / internal status lists (P8)
export async function getProject(uuid) {
  const res = await axios.get(`${BASE}/${uuid}`, config);
  return res.data.data;
}

// Tick / untick a status → fresh { client, internal } lists with their %
export async function setStatusDone(projectUuid, statusUuid, isDone) {
  const res = await axios.patch(
    `${BASE}/${projectUuid}/statuses/${statusUuid}`,
    { isDone },
    config,
  );
  return res.data;
}

export async function deleteProject(uuid) {
  await axios.delete(`${BASE}/${uuid}`, config);
}
