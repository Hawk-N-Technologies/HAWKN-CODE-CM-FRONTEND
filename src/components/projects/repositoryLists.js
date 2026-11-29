/**
 * P9 — helpers for the GitHub repositories list in the project form.
 * Same rules as the backend (validations/project.validation.js).
 */

export const MAX_REPOSITORIES = 10;

export const GITHUB_URL_PATTERN = /^https:\/\/github\.com\/[^/\s]+(?:\/[^/\s]+)?\/?$/;

let keySeed = 0;
export const newRepoKey = () => `r${Date.now().toString(36)}${(keySeed += 1)}`;

const clean = (value) => String(value ?? "").trim();

// API list → editor rows
export const toRepoRows = (list) =>
  (list ?? []).map((repo) => ({ key: newRepoKey(), name: repo.name, url: repo.url }));

// Editor rows → API payload (fully empty rows are ignored)
export const toRepoPayload = (rows) =>
  rows
    .filter((row) => clean(row.name) || clean(row.url))
    .map((row) => ({ name: clean(row.name).replace(/\s+/g, " "), url: clean(row.url) }));

// First problem, or ""
export function validateRepoRows(rows) {
  const items = toRepoPayload(rows);
  if (items.length > MAX_REPOSITORIES) return `At most ${MAX_REPOSITORIES} repositories.`;

  const seen = new Set();
  for (const item of items) {
    if (item.name.length < 2) return "Every repository needs a name (at least 2 characters).";
    if (item.name.length > 100) return "Repository names can be at most 100 characters.";
    if (!GITHUB_URL_PATTERN.test(item.url)) {
      return `"${item.url || item.name}": enter a GitHub link like https://github.com/company/project`;
    }
    const key = item.url.replace(/\/+$/, "").toLowerCase();
    if (seen.has(key)) return `"${item.url}" is listed twice.`;
    seen.add(key);
  }
  return "";
}
