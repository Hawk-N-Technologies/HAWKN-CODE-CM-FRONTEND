/**
 * P8 — helpers for the client / internal status lists in the project form.
 * Same rules as the backend (validations/project.validation.js).
 */

export const MAX_MAIN_STATUSES = 30;
export const MAX_SUB_STATUSES = 20;

let keySeed = 0;
export const newKey = () => `s${Date.now().toString(36)}${(keySeed += 1)}`;

export const clean = (value) => String(value ?? "").trim().replace(/\s+/g, " ");

// API statuses block → editor value
export function toEditorList(block) {
  return (block?.items ?? []).map((item) => ({
    key: newKey(),
    uuid: item.uuid,
    name: item.name,
    isDone: item.isDone,
    children: (item.children ?? []).map((child) => ({
      key: newKey(),
      uuid: child.uuid,
      name: child.name,
      isDone: child.isDone,
    })),
  }));
}

// Editor value → API payload (done states stay on the server)
export function toPayloadList(list) {
  return list.map((item) => ({
    ...(item.uuid ? { uuid: item.uuid } : {}),
    name: clean(item.name),
    children: item.children.map((child) => ({
      ...(child.uuid ? { uuid: child.uuid } : {}),
      name: clean(child.name),
    })),
  }));
}

// First problem in a list (same rules as the backend), or ""
export function validateList(list, label) {
  const check = (items, where) => {
    const seen = new Set();
    for (const item of items) {
      const name = clean(item.name);
      if (name.length < 2) return `${label}: every status needs at least 2 characters${where}.`;
      if (name.length > 100) return `${label}: "${name.slice(0, 20)}…" is longer than 100 characters.`;
      const key = name.toLowerCase();
      if (seen.has(key)) return `${label}: "${name}" is listed twice${where}.`;
      seen.add(key);
    }
    return "";
  };

  const top = check(list, "");
  if (top) return top;

  for (const item of list) {
    const sub = check(item.children, ` under "${clean(item.name)}"`);
    if (sub) return sub;
  }
  return "";
}
