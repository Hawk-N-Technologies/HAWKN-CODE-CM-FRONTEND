import axios from "axios";

/**
 * Developer → All Projects board (P8, read-only).
 * withCredentials sends the HttpOnly login cookie with every request.
 */
const config = { withCredentials: true };

// { projects: [...], pagination } — scope: "ongoing" (default) or "all"
export async function getProjectsBoard({
  search = "",
  page = 1,
  limit = 9,
  scope = "ongoing",
} = {}) {
  const res = await axios.get("/api/developer/projects/board", {
    ...config,
    params: { search: search || undefined, page, limit, scope },
  });
  return res.data.data;
}
