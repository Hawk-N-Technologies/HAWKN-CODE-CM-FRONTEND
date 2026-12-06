/**
 * Role constants and their dashboard entry routes.
 * Keep this the single source of truth for role identifiers so
 * routing, permissions, and UI checks never compare raw strings.
 */
export const ROLES = {
  ADMIN: "admin",
  HR: "hr",
  BD: "bde",
  PROJECT_LEAD: "projectLead",
  DEVELOPER: "developer",
  TESTER: "tester",
  CLIENT: "client",
  // Same access as Admin + HR, no dashboard of its own (lands on Admin's)
  CEO: "ceo",
};

export const ROLE_DASHBOARD_PATH = {
  [ROLES.ADMIN]: "/admin/dashboard",
  [ROLES.HR]: "/hr/dashboard",
  [ROLES.BD]: "/bd/dashboard",
  [ROLES.PROJECT_LEAD]: "/project-lead/dashboard",
  [ROLES.DEVELOPER]: "/developer/dashboard",
  [ROLES.TESTER]: "/tester/dashboard",
  [ROLES.CLIENT]: "/client/dashboard",
  [ROLES.CEO]: "/admin/dashboard",
};

export const ROLE_LABEL = {
  [ROLES.ADMIN]: "Admin",
  [ROLES.HR]: "HR",
  [ROLES.BD]: "Business Development",
  [ROLES.PROJECT_LEAD]: "Project Lead",
  [ROLES.DEVELOPER]: "Developer",
  [ROLES.TESTER]: "Tester",
  [ROLES.CLIENT]: "Client",
  [ROLES.CEO]: "CEO",
};

// Backend role name (e.g. "project_lead", "ceo") → label shown in the UI
export function formatRoleName(name) {
  const value = String(name ?? "").trim();
  if (!value) return "";

  const known = ROLE_LABEL[value] ?? { project_lead: "Project Lead" }[value];
  if (known) return known;

  return value
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(" ");
}

// CEO may open every Admin and HR page
export function canOpenRoleArea(role, allowedRoles = []) {
  if (allowedRoles.includes(role)) return true;

  return (
    role === ROLES.CEO &&
    (allowedRoles.includes(ROLES.ADMIN) || allowedRoles.includes(ROLES.HR))
  );
}