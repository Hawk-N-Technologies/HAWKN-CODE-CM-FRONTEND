import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useForm } from "react-hook-form";
import {
  AlertTriangle,
  Check,
  PencilLine,
  Plus,
  UploadCloud,
  X,
} from "lucide-react";
import Button from "../common/Button";
import Modal from "../common/Modal";
import Input from "../common/Input";
import TextArea from "../common/TextArea";
import Select from "../common/Select";
import { showToast } from "../common/Toast";
import { getErrorMessage, getFieldErrors } from "../../services/payrollService";
import {
  addCredential,
  addProjectType,
  createProject,
  getProject,
  updateProject,
  uploadDocuments,
} from "../../services/projectService";
import StatusListEditor from "./StatusListEditor";
import { toEditorList, toPayloadList, validateList } from "./statusLists";
import RepositoryListEditor from "./RepositoryListEditor";
import { toRepoPayload, toRepoRows, validateRepoRows } from "./repositoryLists";
import { CredentialFields, DocumentDrafts } from "./ResourceInputs";
import {
  DEFAULT_CREDENTIAL_TYPES,
  checkCredential,
  credentialPayload,
  emptyCredential,
} from "./resourceRules";

/**
 * Project setup page (P7) — one form for Admin and BD, create + edit.
 *
 *   editing  = null → create;  a project → edit
 *   options  = { clients, projectLeads, projectTypes } from /api/admin/projects/options
 *   statuses = the status list the page allows
 *
 * If the project's client / lead / type is no longer in the lists, it's still
 * shown (marked) so editing other fields doesn't silently change it.
 *
 * P8: client + internal status lists. On edit they're loaded from the server
 * first; if that fails they're not sent, so the saved lists stay unchanged.
 * Done states are never sent from here — only names and order.
 *
 * P9: GitHub repositories (name + link) are part of the project and saved
 * with it. On CREATE, documents and credentials can be added too; they are
 * saved right after the project. On edit they're managed from the details.
 */

const TIERS = ["Tier I", "Tier II", "Tier III"];

// Select's built-in placeholder ("") is disabled, so "no lead" needs its own value
const NO_LEAD = "none";

const MAX_BRD_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_BRD_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

// Same rules as the backend (validations/project.validation.js)
const CODE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{1,29}$/;
const PHONE_PATTERN = /^\+?[0-9][0-9\s()-]{5,18}[0-9]$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const EMPTY_FORM = {
  name: "",
  code: "",
  clientUuid: "",
  projectType: "",
  projectLeadUuid: NO_LEAD,
  tier: "Tier I",
  coordinatorName: "",
  coordinatorPhone: "",
  coordinatorEmail: "",
  description: "",
  startDate: "",
  deadline: "",
  internalDeadline: "",
  status: "Planning",
  progress: 0,
  serverUrl: "",
};

function valuesFromProject(project) {
  return {
    name: project.name ?? "",
    code: project.code ?? "",
    clientUuid: project.client?.uuid ?? project.clientUuid ?? "",
    projectType: project.projectType ?? "",
    projectLeadUuid: project.projectLead?.uuid ?? NO_LEAD,
    tier: project.tier ?? "Tier I",
    coordinatorName: project.coordinatorName ?? "",
    coordinatorPhone: project.coordinatorPhone ?? "",
    coordinatorEmail: project.coordinatorEmail ?? "",
    description: project.description ?? "",
    startDate: project.startDate ?? "",
    deadline: project.deadline ?? "",
    internalDeadline: project.internalDeadline ?? "",
    status: project.status ?? "Planning",
    progress: project.progress ?? 0,
    serverUrl: project.serverUrl ?? "",
  };
}

// Backend field errors → under the matching inputs
function applyServerErrors(error, setError) {
  const fieldErrors = getFieldErrors(error);
  if (!fieldErrors) return;
  Object.entries(fieldErrors).forEach(([field, message]) => {
    if (field) setError(field, { type: "server", message });
  });
}

function Section({ title, hint, children }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="mb-4">
        <h3 className="text-sm font-bold text-cm-navy-950">{title}</h3>
        {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Project type: pick from the list, or add a new one right here
// ---------------------------------------------------------------------------

function ProjectTypeField({ types, error, registerProps, onAdded }) {
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [addError, setAddError] = useState("");
  const [saving, setSaving] = useState(false);

  const cancel = () => {
    setAdding(false);
    setNewName("");
    setAddError("");
  };

  const save = async () => {
    const name = newName.trim().replace(/\s+/g, " ");
    if (name.length < 2) {
      setAddError("Type name is too short");
      return;
    }
    if (name.length > 100) {
      setAddError("Max 100 characters");
      return;
    }

    setSaving(true);
    setAddError("");
    try {
      const res = await addProjectType(name);
      onAdded(res.data);
      showToast.success(res.message || "Project type added.");
      cancel();
    } catch (err) {
      setAddError(getErrorMessage(err, "Couldn't add the project type."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <Select
        label="Project Type"
        required
        placeholder="Select project type..."
        options={types.map((name) => ({ value: name, label: name }))}
        error={error}
        {...registerProps}
      />

      {adding ? (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <input
              autoFocus
              value={newName}
              maxLength={100}
              onChange={(event) => setNewName(event.target.value)}
              onKeyDown={(event) => {
                // Enter adds the type instead of submitting the whole form
                if (event.key === "Enter") {
                  event.preventDefault();
                  save();
                }
                if (event.key === "Escape") {
                  event.stopPropagation();
                  cancel();
                }
              }}
              placeholder="New type, e.g. SaaS Platform"
              aria-label="New project type name"
              className="h-9 min-w-0 flex-1 rounded-lg border border-cm-border bg-white px-3 text-sm focus:border-cm-focus focus:outline-none focus:ring-2 focus:ring-cm-focus/30"
            />
            <button
              type="button"
              onClick={save}
              disabled={saving}
              aria-label="Add this project type"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-cm-navy-950 text-white transition hover:bg-cm-navy-800 disabled:opacity-50"
            >
              <Check className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={cancel}
              disabled={saving}
              aria-label="Cancel adding a project type"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-cm-border text-slate-500 transition hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {addError && (
            <p className="text-xs font-medium text-cm-danger-600" role="alert">
              {addError}
            </p>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="inline-flex w-fit items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900"
        >
          <Plus className="h-3.5 w-3.5" />
          Add a new type
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// The form
// ---------------------------------------------------------------------------

export default function ProjectSetupForm({
  editing,
  options,
  statuses,
  onSaved,
  onCancel,
}) {
  const isEdit = Boolean(editing);
  const brdInputRef = useRef(null);
  const [brdFile, setBrdFile] = useState(null);
  const [brdFileError, setBrdFileError] = useState("");
  const [addedTypes, setAddedTypes] = useState([]);

  // P8 status lists: "ready" = safe to send; edit starts "loading"
  const [statusLists, setStatusLists] = useState({ client: [], internal: [] });
  const [statusState, setStatusState] = useState(isEdit ? "loading" : "ready");
  const [statusError, setStatusError] = useState("");

  // P9: repositories (sent with the project once loaded / on create)
  const [repoRows, setRepoRows] = useState([]);
  const [repoError, setRepoError] = useState("");

  // P9 (create only): documents + credentials saved right after the project
  const [documentDrafts, setDocumentDrafts] = useState([]);
  const [credentialDrafts, setCredentialDrafts] = useState([]);
  const [resourceError, setResourceError] = useState("");

  useEffect(() => {
    if (!isEdit) return undefined;
    let active = true;

    getProject(editing.uuid)
      .then((project) => {
        if (!active) return;
        setStatusLists({
          client: toEditorList(project.statuses?.client),
          internal: toEditorList(project.statuses?.internal),
        });
        setRepoRows(toRepoRows(project.repositories));
        setStatusState("ready");
      })
      .catch(() => {
        if (active) setStatusState("error");
      });

    return () => {
      active = false;
    };
  }, [isEdit, editing?.uuid]);

  const setList = (kind) => (next) => {
    setStatusLists((current) => ({ ...current, [kind]: next }));
    if (statusError) setStatusError("");
  };

  const hasInternalStatuses =
    statusState === "ready" && statusLists.internal.length > 0;

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: isEdit ? valuesFromProject(editing) : EMPTY_FORM,
  });

  const clientOptions = useMemo(() => {
    const list = (options.clients ?? []).map((client) => ({
      value: client.uuid,
      label: client.name,
    }));
    const currentClientUuid = editing?.client?.uuid ?? editing?.clientUuid;
    if (
      isEdit &&
      currentClientUuid &&
      !list.some((option) => option.value === currentClientUuid)
    ) {
      list.push({
        value: currentClientUuid,
        label: `${editing.client?.name ?? "Current client"} (inactive)`,
      });
    }
    return list;
  }, [options.clients, isEdit, editing]);

  const leadOptions = useMemo(() => {
    const list = [
      { value: NO_LEAD, label: "Unassigned" },
      ...(options.projectLeads ?? []).map((lead) => ({
        value: lead.uuid,
        label: lead.fullName,
      })),
    ];
    const current = editing?.projectLead;
    if (current && !list.some((option) => option.value === current.uuid)) {
      list.push({
        value: current.uuid,
        label: `${current.fullName} (no longer a lead)`,
      });
    }
    return list;
  }, [options.projectLeads, editing]);

  // Company list + types added in this form + the project's own (old) type
  const typeNames = useMemo(() => {
    const names = [
      ...(options.projectTypes ?? []).map((type) => type.name),
      ...addedTypes,
    ];
    if (isEdit && editing.projectType) names.push(editing.projectType);

    const seen = new Set();
    return names
      .filter((name) => {
        const key = name.toLowerCase();
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .sort((a, b) => a.localeCompare(b));
  }, [options.projectTypes, addedTypes, isEdit, editing]);

  const statusOptions = useMemo(() => {
    const list = [...statuses];
    // Keep a status the page doesn't list (e.g. "Phase 2" opened from BD)
    if (isEdit && editing.status && !list.includes(editing.status)) {
      list.push(editing.status);
    }
    return list.map((status) => ({ value: status, label: status }));
  }, [statuses, isEdit, editing]);

  const noClients = clientOptions.length === 0;

  const handleTypeAdded = (type) => {
    // Render the new option first, then select it (the <select> can only
    // pick a value that already exists as an option)
    flushSync(() => setAddedTypes((list) => [...list, type.name]));
    setValue("projectType", type.name, { shouldValidate: true });
  };

  const handleBRDFileChange = (event) => {
    const selectedFile = event.target.files?.[0] ?? null;
    setBrdFileError("");
    setBrdFile(null);

    if (!selectedFile) return;

    if (!ALLOWED_BRD_MIME_TYPES.includes(selectedFile.type)) {
      event.target.value = "";
      setBrdFileError("Only PDF, DOC, and DOCX files are allowed.");
      return;
    }

    if (selectedFile.size > MAX_BRD_FILE_SIZE) {
      event.target.value = "";
      setBrdFileError("BRD file size must not exceed 10 MB.");
      return;
    }

    setBrdFile(selectedFile);
  };

  const removeBRDFile = () => {
    setBrdFile(null);
    setBrdFileError("");
    if (brdInputRef.current) brdInputRef.current.value = "";
  };

  const saveCreateExtras = async (projectUuid) => {
    const problems = [];

    if (documentDrafts.length) {
      try {
        await uploadDocuments(
          projectUuid,
          documentDrafts.map((draft) => draft.file),
          documentDrafts.map((draft) => draft.name.trim()),
        );
      } catch (error) {
        problems.push(`documents: ${getErrorMessage(error, "upload failed")}`);
      }
    }

    let savedCredentials = 0;
    for (const draft of credentialDrafts) {
      try {
        await addCredential(projectUuid, credentialPayload(draft));
        savedCredentials += 1;
      } catch (error) {
        problems.push(`credential "${draft.label.trim()}": ${getErrorMessage(error, "not saved")}`);
        // Same reason for the rest (e.g. vault switched off) — stop here
        if (error?.response?.status === 503) break;
      }
    }

    if (problems.length) {
      showToast.warning(
        `The project was saved, but some items weren't — ${problems.join("; ")}. Add them from the project details.`,
        { autoClose: 9000 },
      );
    } else {
      const parts = [];
      if (documentDrafts.length) parts.push(`${documentDrafts.length} document${documentDrafts.length === 1 ? "" : "s"}`);
      if (savedCredentials) parts.push(`${savedCredentials} credential${savedCredentials === 1 ? "" : "s"}`);
      if (parts.length) showToast.success(`Also saved ${parts.join(" and ")}.`);
    }
  };

  const onSubmit = async (values) => {
    if (brdFileError) return;

    if (statusState === "loading") {
      showToast.error("Statuses are still loading — try again in a moment.");
      return;
    }

    if (statusState === "ready") {
      const problem =
        validateList(statusLists.client, "Client statuses") ||
        validateList(statusLists.internal, "Internal statuses");
      if (problem) {
        setStatusError(problem);
        showToast.error(problem);
        return;
      }
    }

    if (statusState === "ready") {
      const repoProblem = validateRepoRows(repoRows);
      if (repoProblem) {
        setRepoError(repoProblem);
        showToast.error(repoProblem);
        return;
      }
    }

    if (!isEdit) {
      const credentialProblem = credentialDrafts.map(checkCredential).find(Boolean);
      const unnamed = documentDrafts.find((draft) => draft.name.trim().length > 150);
      const problem =
        credentialProblem ||
        (unnamed ? "Document names can be at most 150 characters." : "");
      if (problem) {
        setResourceError(problem);
        showToast.error(problem);
        return;
      }
    }

    const payload = {
      ...values,
      code: values.code.trim().toUpperCase(),
      progress: Number(values.progress),
      projectLeadUuid:
        values.projectLeadUuid === NO_LEAD ? null : values.projectLeadUuid,
    };

    // The project endpoints use Multer single("brdFile"), so always send
    // multipart data, even when no BRD is attached.
    const formData = new FormData();
    Object.entries(payload).forEach(([key, value]) => {
      if (value === undefined) return;
      formData.append(key, value === null ? "" : String(value));
    });
    if (brdFile) formData.append("brdFile", brdFile);

    // Only when the lists were loaded (edit) or started empty (create)
    if (statusState === "ready") {
      formData.append(
        "statuses",
        JSON.stringify({
          client: toPayloadList(statusLists.client),
          internal: toPayloadList(statusLists.internal),
        }),
      );
      formData.append("repositories", JSON.stringify(toRepoPayload(repoRows)));
    }

    try {
      const res = isEdit
        ? await updateProject(editing.uuid, formData)
        : await createProject(formData);

      showToast.success(
        res.message ||
          (isEdit
            ? "Project updated successfully."
            : "Project created successfully."),
      );

      // P9 (create): save the queued documents + credentials. The project is
      // already saved, so a problem here is reported but doesn't undo it.
      if (!isEdit && (documentDrafts.length || credentialDrafts.length)) {
        await saveCreateExtras(res.data.uuid);
      }

      onSaved();
    } catch (error) {
      applyServerErrors(error, setError);
      const fieldErrors = getFieldErrors(error);
      if (fieldErrors?.statuses) setStatusError(fieldErrors.statuses);
      if (fieldErrors?.repositories) setRepoError(fieldErrors.repositories);
      showToast.error(
        getErrorMessage(
          error,
          `Couldn't ${isEdit ? "update" : "create"} project.`,
        ),
      );
    }
  };

  return (
    <Modal
      open
      onClose={onCancel}
      title={isEdit ? `Edit project — ${editing.name}` : "Create a project"}
      description={
        isEdit
          ? "Update the project's setup, coordinator, timeline and resources."
          : "Only the name, client and type are needed. Everything else can be added later."
      }
      icon={isEdit ? PencilLine : Plus}
      eyebrow="PROJECT MANAGEMENT"
      size="xl"
      closeDisabled={isSubmitting}
    >
      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="flex min-h-0 flex-col bg-slate-50/70"
      >
        <fieldset
          disabled={isSubmitting}
          className="flex min-w-0 flex-col gap-5 px-5 py-6 sm:px-8"
        >
          {noClients && (
            <div className="flex items-start gap-2 rounded-xl border border-cm-warning-600/30 bg-cm-warning-100 p-3 text-sm text-cm-warning-600">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>
                No active clients yet — add a client in Client Management first.
              </span>
            </div>
          )}

          {/* 1. BASICS */}
          <Section
            title="Project basics"
            hint="Name, code, client and type identify the project everywhere."
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Input
                label="Project Name"
                required
                error={errors.name?.message}
                {...register("name", {
                  required: "Project name is required",
                  validate: (value) =>
                    value.trim().length >= 2 || "Project name is too short",
                  maxLength: { value: 255, message: "Max 255 characters" },
                })}
              />

              <Input
                label="Project Code"
                placeholder={isEdit ? "" : "Auto, e.g. PRJ-0012"}
                helperText={
                  isEdit
                    ? "Letters, numbers, - or _. Must be unique."
                    : "Leave empty to generate the next code automatically."
                }
                className="uppercase placeholder:normal-case"
                error={errors.code?.message}
                {...register("code", {
                  validate: (value) => {
                    const code = value.trim();
                    if (!code) {
                      return isEdit ? "Project code can't be empty" : true;
                    }
                    return (
                      CODE_PATTERN.test(code) ||
                      "2–30 letters, numbers, - or _ (e.g. PRJ-0012)"
                    );
                  },
                })}
              />

              <Select
                label="Client"
                required
                placeholder="Select client..."
                options={clientOptions}
                error={errors.clientUuid?.message}
                {...register("clientUuid", { required: "Select a client" })}
              />

              <ProjectTypeField
                types={typeNames}
                error={errors.projectType?.message}
                registerProps={register("projectType", {
                  required: "Select a project type",
                })}
                onAdded={handleTypeAdded}
              />

              <Select
                label="Project Lead"
                options={leadOptions}
                error={errors.projectLeadUuid?.message}
                {...register("projectLeadUuid")}
              />

              <Select
                label="Project Tier"
                options={TIERS.map((tier) => ({ value: tier, label: tier }))}
                error={errors.tier?.message}
                {...register("tier")}
              />
            </div>
          </Section>

          {/* 2. COORDINATOR + NOTES */}
          <Section
            title="Client coordinator & notes"
            hint="The person on the client's side we coordinate with. All optional."
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <Input
                label="Coordinator Name"
                placeholder="e.g. Riya Shah"
                error={errors.coordinatorName?.message}
                {...register("coordinatorName", {
                  maxLength: { value: 150, message: "Max 150 characters" },
                })}
              />

              <Input
                label="Coordinator Phone"
                type="tel"
                placeholder="+91 98765 43210"
                error={errors.coordinatorPhone?.message}
                {...register("coordinatorPhone", {
                  validate: (value) =>
                    !value.trim() ||
                    PHONE_PATTERN.test(value.trim()) ||
                    "Enter a valid phone number",
                })}
              />

              <Input
                label="Coordinator Email"
                type="email"
                placeholder="name@client.com"
                error={errors.coordinatorEmail?.message}
                {...register("coordinatorEmail", {
                  validate: (value) =>
                    !value.trim() ||
                    EMAIL_PATTERN.test(value.trim()) ||
                    "Enter a valid email address",
                })}
              />
            </div>

            <div className="mt-4">
              <TextArea
                label="Notes"
                rows={3}
                placeholder="Scope, goals, anything the team should know..."
                error={errors.description?.message}
                {...register("description", {
                  maxLength: { value: 5000, message: "Max 5000 characters" },
                })}
              />
            </div>
          </Section>

          {/* 3. TIMELINE */}
          <Section
            title="Timeline"
            hint="Deadlines are optional. The internal deadline is the team's own target."
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              <Input
                label="Start Date"
                type="date"
                error={errors.startDate?.message}
                {...register("startDate")}
              />

              <Input
                label="Client Deadline"
                type="date"
                error={errors.deadline?.message}
                {...register("deadline", {
                  validate: (value, all) =>
                    !value ||
                    !all.startDate ||
                    value >= all.startDate ||
                    "Deadline can't be before the start date",
                })}
              />

              <Input
                label="Internal Deadline"
                type="date"
                helperText="On or before the client deadline."
                error={errors.internalDeadline?.message}
                {...register("internalDeadline", {
                  validate: (value, all) => {
                    if (!value) return true;
                    if (all.startDate && value < all.startDate) {
                      return "Can't be before the start date";
                    }
                    if (all.deadline && value > all.deadline) {
                      return "Should be on or before the client deadline";
                    }
                    return true;
                  },
                })}
              />
            </div>
          </Section>

          {/* 4. CLIENT + INTERNAL STATUSES (P8) */}
          {statusState === "loading" && (
            <Section title="Client & internal statuses">
              <p className="text-sm text-slate-500">Loading statuses…</p>
            </Section>
          )}

          {statusState === "error" && (
            <Section title="Client & internal statuses">
              <p className="text-sm text-cm-warning-600" role="alert">
                Couldn't load this project's statuses. Saving now keeps them as
                they are — reopen the form to edit them.
              </p>
            </Section>
          )}

          {statusState === "ready" && (
            <>
              <Section
                title="Client statuses"
                hint="Optional. The steps the client sees. % complete = finished steps ÷ all steps (a step with sub-statuses counts through them)."
              >
                <StatusListEditor
                  label="Client"
                  value={statusLists.client}
                  onChange={setList("client")}
                  suggestions={options.statusOptions?.client ?? []}
                />
              </Section>

              <Section
                title="Internal statuses"
                hint="Optional. The team's own steps — they set the project progress. Tick them done from the project details."
              >
                <StatusListEditor
                  label="Internal"
                  value={statusLists.internal}
                  onChange={setList("internal")}
                  suggestions={options.statusOptions?.internal ?? []}
                />
              </Section>

              {statusError && (
                <p
                  className="-mt-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
                  role="alert"
                >
                  {statusError}
                </p>
              )}
            </>
          )}

          {/* 5. STATUS */}
          <Section title="Status & progress">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Select
                label="Status"
                options={statusOptions}
                helperText="Completed sets progress to 100%."
                error={errors.status?.message}
                {...register("status", {
                  onChange: (event) => {
                    if (event.target.value === "Completed") {
                      setValue("progress", 100, { shouldValidate: true });
                    }
                  },
                })}
              />

              {hasInternalStatuses ? (
                <div className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium text-cm-text">
                    Progress (%)
                  </span>
                  <p className="flex min-h-10 items-center rounded-cm-md border border-cm-border bg-cm-bg px-3 text-sm text-slate-600">
                    Calculated from the internal statuses
                  </p>
                </div>
              ) : (
                <Input
                  label="Progress (%)"
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  error={errors.progress?.message}
                  {...register("progress", {
                    validate: (value) =>
                      (Number.isInteger(Number(value)) &&
                        Number(value) >= 0 &&
                        Number(value) <= 100) ||
                      "Enter a whole number from 0 to 100",
                  })}
                />
              )}
            </div>
          </Section>

          {/* 6. TECHNICAL RESOURCES */}
          <Section
            title="Technical resources"
            hint="Repositories (name + GitHub link) and the deployment address."
          >
            <div className="space-y-4">
              <div>
                <p className="mb-2 text-sm font-medium text-cm-text">
                  GitHub repositories
                </p>
                {statusState === "ready" ? (
                  <RepositoryListEditor
                    rows={repoRows}
                    onChange={(rows) => {
                      setRepoRows(rows);
                      if (repoError) setRepoError("");
                    }}
                  />
                ) : (
                  <p className="text-sm text-slate-500">
                    {statusState === "loading"
                      ? "Loading repositories…"
                      : "Couldn't load the repositories — saving keeps them as they are."}
                  </p>
                )}
                {repoError && (
                  <p className="mt-2 text-xs font-medium text-cm-danger-600" role="alert">
                    {repoError}
                  </p>
                )}
              </div>

              <Input
                label="Server / Deployment URL"
                type="url"
                placeholder="https://your-project.com"
                helperText="Live application, staging environment or server URL."
                error={errors.serverUrl?.message}
                {...register("serverUrl", {
                  validate: (value) =>
                    !value ||
                    /^https?:\/\/.+\..+/.test(value) ||
                    "Enter a valid server URL",
                })}
              />
            </div>
          </Section>

          {/* 7. DOCUMENTS + CREDENTIALS (P9) */}
          {isEdit ? (
            <Section title="Documents & credentials">
              <p className="text-sm text-slate-600">
                Manage this project's documents and credentials from its
                details (View → Resources).
              </p>
            </Section>
          ) : (
            <>
              <Section
                title="Project documents"
                hint="Optional. Uploaded right after the project is created."
              >
                <DocumentDrafts
                  drafts={documentDrafts}
                  onChange={(next) => {
                    setDocumentDrafts(next);
                    if (resourceError) setResourceError("");
                  }}
                  disabled={isSubmitting}
                />
              </Section>

              <Section
                title="Credentials"
                hint="Optional. Database, server or any other login. Saved encrypted; only admins can view them later, with their password."
              >
                {options.credentialsEnabled ? (
                  <div className="flex flex-col gap-3">
                    {credentialDrafts.map((draft, index) => (
                      <div
                        key={draft.key}
                        className="rounded-xl border border-slate-200 bg-slate-50/60 p-3"
                      >
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-500">
                            Credential {index + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setCredentialDrafts((list) =>
                                list.filter((item) => item.key !== draft.key),
                              )
                            }
                            className="text-xs font-semibold text-red-600 hover:text-red-700"
                          >
                            Remove
                          </button>
                        </div>
                        <CredentialFields
                          idPrefix={`new-credential-${index}`}
                          value={draft}
                          types={DEFAULT_CREDENTIAL_TYPES}
                          disabled={isSubmitting}
                          onChange={(next) => {
                            setCredentialDrafts((list) =>
                              list.map((item) => (item.key === draft.key ? next : item)),
                            );
                            if (resourceError) setResourceError("");
                          }}
                        />
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        setCredentialDrafts((list) => [...list, emptyCredential()])
                      }
                      disabled={credentialDrafts.length >= 10}
                      className="inline-flex w-fit items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900 disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add credential
                    </button>
                  </div>
                ) : (
                  <p className="text-sm text-cm-warning-600">
                    The credentials vault isn't switched on for this server yet
                    (CREDENTIAL_KEY). Ask the server admin to set it up.
                  </p>
                )}
              </Section>

              {resourceError && (
                <p
                  className="-mt-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
                  role="alert"
                >
                  {resourceError}
                </p>
              )}
            </>
          )}

          {/* 8. BRD */}
          <Section
            title="Business Requirements Document (BRD)"
            hint={
              isEdit
                ? "Optional: upload a replacement BRD. It goes to admin approval; leaving this empty keeps the current BRD."
                : "Optional: attach the first BRD. It goes to admin approval after the project is created."
            }
          >
            <div className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-6 text-center transition hover:border-slate-400">
              <UploadCloud className="mx-auto mb-3 h-8 w-8 text-slate-400" />
              <label htmlFor="project-brd-file" className="cursor-pointer">
                <span className="text-sm font-semibold text-cm-navy-800">
                  {isEdit ? "Choose replacement BRD" : "Choose BRD file"}
                </span>
                <span className="mt-1 block text-xs text-slate-500">
                  PDF, DOC or DOCX · Maximum 10 MB
                </span>
              </label>
              <input
                ref={brdInputRef}
                id="project-brd-file"
                type="file"
                accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="sr-only"
                onChange={handleBRDFileChange}
                disabled={isSubmitting}
              />
              <label
                htmlFor="project-brd-file"
                className="mt-3 inline-flex cursor-pointer items-center rounded-lg bg-cm-navy-950 px-4 py-2 text-sm font-semibold text-white transition hover:bg-cm-navy-800"
              >
                Browse files
              </label>
            </div>

            {brdFileError && (
              <p className="mt-2 text-sm text-red-600" role="alert">
                {brdFileError}
              </p>
            )}

            {brdFile && (
              <div className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-cm-border bg-white p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-cm-navy-950">
                    {brdFile.name}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {(brdFile.size / 1024).toFixed(1)} KB
                  </p>
                </div>
                <button
                  type="button"
                  onClick={removeBRDFile}
                  className="rounded-md p-2 text-slate-500 transition hover:bg-slate-100 hover:text-red-600"
                  aria-label="Remove selected BRD file"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
          </Section>
        </fieldset>

        {/* FOOTER */}
        <div className="flex shrink-0 justify-end gap-3 border-t border-slate-200 bg-white px-5 py-4 sm:px-8">
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={onCancel}
          >
            Cancel
          </Button>

          <Button type="submit" loading={isSubmitting} disabled={noClients}>
            {isEdit ? "Save Changes" : "Create Project"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
