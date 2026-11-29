/**
 * P9 — rules for project documents and credentials (same as the backend:
 * middleware/projectDocumentUpload.js, validations/project.validation.js).
 */

export const MAX_DOCUMENT_SIZE = 20 * 1024 * 1024;
export const MAX_DOCUMENTS_PER_UPLOAD = 10;

export const DOCUMENT_EXTENSIONS = [
  ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx",
  ".txt", ".csv", ".png", ".jpg", ".jpeg", ".webp", ".zip",
];

export const DOCUMENT_TYPES_LABEL =
  "PDF, Word, Excel, PowerPoint, TXT, CSV, PNG, JPG, WEBP or ZIP · up to 20 MB each";

export const DEFAULT_CREDENTIAL_TYPES = [
  "Database",
  "Server",
  "Hosting / Cloud",
  "Domain / DNS",
  "Email / SMTP",
  "Third-party API",
  "Admin panel",
  "Other",
];

let keySeed = 0;
export const newResourceKey = () => `d${Date.now().toString(36)}${(keySeed += 1)}`;

const extensionOf = (name) => {
  const dot = String(name).lastIndexOf(".");
  return dot >= 0 ? String(name).slice(dot).toLowerCase() : "";
};

// "Design spec v2.pdf" → "Design spec v2"
export const nameWithoutExtension = (fileName) => {
  const dot = String(fileName).lastIndexOf(".");
  return (dot > 0 ? String(fileName).slice(0, dot) : String(fileName)).trim();
};

// Problem with one file, or ""
export function checkDocumentFile(file) {
  if (!DOCUMENT_EXTENSIONS.includes(extensionOf(file.name))) {
    return `"${file.name}" isn't an allowed type (${DOCUMENT_TYPES_LABEL}).`;
  }
  if (file.size > MAX_DOCUMENT_SIZE) return `"${file.name}" is bigger than 20 MB.`;
  return "";
}

export const formatBytes = (bytes) => {
  const value = Number(bytes) || 0;
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
};

export const emptyCredential = () => ({
  key: newResourceKey(),
  type: "",
  label: "",
  host: "",
  username: "",
  password: "",
  notes: "",
});

// Problem with one credential draft, or ""
export function checkCredential(draft) {
  const type = draft.type.trim();
  const label = draft.label.trim();
  if (type.length < 2) return "Choose or type a credential type (at least 2 characters).";
  if (type.length > 50) return "Credential type can be at most 50 characters.";
  if (label.length < 2) return "Give each credential a name (at least 2 characters).";
  if (label.length > 150) return "Credential name can be at most 150 characters.";
  if (draft.host.trim().length > 500) return "Host / URL can be at most 500 characters.";
  if (draft.username.trim().length > 255) return "Username can be at most 255 characters.";
  if (draft.password.length > 1000) return "Password / secret can be at most 1000 characters.";
  if (draft.notes.trim().length > 2000) return "Notes can be at most 2000 characters.";
  const hasSecret = [draft.host, draft.username, draft.password, draft.notes].some(
    (value) => String(value).trim() !== "",
  );
  if (!hasSecret) return `"${label}": fill in at least one of host, username, password or notes.`;
  return "";
}

export const credentialPayload = (draft) => ({
  type: draft.type.trim(),
  label: draft.label.trim(),
  host: draft.host.trim(),
  username: draft.username.trim(),
  password: draft.password,
  notes: draft.notes.trim(),
});
