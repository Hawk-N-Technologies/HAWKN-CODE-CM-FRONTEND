import { apiRequest } from "./client";

// Admin only. Writes return the full response so the page can show the server's message.
export const listUsers = () => apiRequest("/users");
export const createUser = (body) => apiRequest("/users", { method: "POST", body, full: true });
export const updateUser = (id, body) =>
  apiRequest(`/users/${encodeURIComponent(id)}`, { method: "PATCH", body, full: true });
