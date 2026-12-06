import { useEffect, useId, useMemo, useRef } from "react";
import { Eye, FileImage, FileText, RefreshCw, Upload, X } from "lucide-react";
import {
  EMPLOYEE_DOCUMENTS,
  MAX_DOCUMENT_SIZE_MB,
  getEmployeeDocumentUrl,
} from "../../services/employeeDocumentService";

/**
 * The four employee documents in the Add / Edit employee forms:
 * PAN card, Aadhaar card, bank passbook photo, passport size photo.
 *
 * files:     { panCard: File | null, … }      newly chosen files
 * existing:  { panCard: { uuid, fileName } | null, … }  already uploaded (edit)
 * errors:    { panCard: "message", … }
 * required:  every document must be chosen (adding an employee)
 * onChange(key, file | null, errorMessage)
 */

const formatSize = (bytes) =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;

// Check type + size on this side too (the server checks again)
function checkFile(file, accept) {
  const extensions = accept
    .split(",")
    .filter((item) => item.startsWith("."))
    .map((item) => item.toLowerCase());
  const name = file.name.toLowerCase();

  if (!extensions.some((extension) => name.endsWith(extension))) {
    return `Upload a ${extensions.map((item) => item.slice(1).toUpperCase()).join(", ")} file.`;
  }

  if (file.size > MAX_DOCUMENT_SIZE_MB * 1024 * 1024) {
    return `File must be ${MAX_DOCUMENT_SIZE_MB} MB or smaller.`;
  }

  return "";
}

function DocumentCard({ document, file, existing, error, required, onChange }) {
  const inputId = useId();
  const inputRef = useRef(null);
  const isImage = document.key === "passportPhoto";

  // Small preview of a newly chosen passport photo (released when it changes)
  const previewUrl = useMemo(
    () => (isImage && file ? URL.createObjectURL(file) : ""),
    [file, isImage],
  );
  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  const pick = (event) => {
    const chosen = event.target.files?.[0];
    event.target.value = "";
    if (!chosen) return;

    const problem = checkFile(chosen, document.accept);
    onChange(document.key, problem ? null : chosen, problem);
  };

  const Icon = isImage ? FileImage : FileText;

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={inputId} className="text-sm font-medium text-cm-text">
        {document.label}
        {required && (
          <span className="ml-0.5 text-cm-danger-600" aria-hidden="true">
            *
          </span>
        )}
      </label>

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={document.accept}
        onChange={pick}
        className="sr-only"
        aria-invalid={Boolean(error) || undefined}
      />

      {file ? (
        // Newly chosen file
        <div className="flex min-h-[64px] items-center gap-3 rounded-cm-md border border-cm-blue-500/30 bg-cm-blue-50 px-3 py-2.5">
          {previewUrl ? (
            <img src={previewUrl} alt="" className="h-11 w-11 shrink-0 rounded-lg object-cover ring-1 ring-cm-border" />
          ) : (
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white text-cm-blue-600 ring-1 ring-cm-border">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-cm-text" title={file.name}>
              {file.name}
            </p>
            <p className="text-xs text-cm-text-muted">
              {formatSize(file.size)}
              {existing ? " · replaces the current file" : " · ready to upload"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChange(document.key, null, "")}
            aria-label={`Remove ${document.label}`}
            title="Remove"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-cm-text-muted transition hover:bg-white hover:text-cm-danger-600"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : existing ? (
        // Already uploaded (editing)
        <div className="flex min-h-[64px] items-center gap-3 rounded-cm-md border border-cm-border bg-cm-bg px-3 py-2.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-cm-success-100 text-cm-success-600">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-cm-text" title={existing.fileName}>
              {existing.fileName}
            </p>
            <p className="text-xs text-cm-success-600">Uploaded</p>
          </div>
          <a
            href={getEmployeeDocumentUrl(existing.uuid)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`View ${document.label}`}
            title="View"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-cm-text-muted transition hover:bg-white hover:text-cm-navy-950"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            aria-label={`Replace ${document.label}`}
            title="Replace"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-cm-text-muted transition hover:bg-white hover:text-cm-navy-950"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : (
        // Nothing yet
        <label
          htmlFor={inputId}
          className={[
            "flex min-h-[64px] cursor-pointer items-center gap-3 rounded-cm-md border border-dashed bg-cm-bg px-3 py-2.5 transition",
            "hover:border-cm-blue-500 hover:bg-cm-blue-50/60",
            error ? "border-cm-danger-600" : "border-cm-border",
          ].join(" ")}
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white text-cm-text-muted ring-1 ring-cm-border">
            <Upload className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-cm-navy-950">Choose file</span>
            <span className="block text-xs text-cm-text-muted">{document.hint}</span>
          </span>
        </label>
      )}

      {error && <p className="text-sm text-cm-danger-600">{error}</p>}
    </div>
  );
}

export default function EmployeeDocumentsField({
  files = {},
  existing = {},
  errors = {},
  required = false,
  onChange,
}) {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {EMPLOYEE_DOCUMENTS.map((document) => (
        <DocumentCard
          key={document.key}
          document={document}
          file={files[document.key] || null}
          existing={existing?.[document.key] || null}
          error={errors[document.key]}
          required={required}
          onChange={onChange}
        />
      ))}
    </div>
  );
}
