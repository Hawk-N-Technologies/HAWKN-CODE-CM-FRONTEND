import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FolderKanban,
  PlayCircle,
} from "lucide-react";

import Button from "../../components/common/Button";
import Badge from "../../components/common/Badge";
import ErrorState from "../../components/common/ErrorState";
import StatCard from "../../components/cards/StatCard";
import DataTable from "../../components/tables/DataTable";
import TableSearch from "../../components/tables/TableSearch";
import { showToast } from "../../components/common/Toast";
import { getErrorMessage } from "../../services/payrollService";
import ProjectSetupForm from "../../components/projects/ProjectSetupForm";
import ProjectStatusPanel from "../../components/projects/ProjectStatusPanel";
import ProjectResourcesPanel from "../../components/projects/ProjectResourcesPanel";
import {
  deleteProject,
  getProjectOptions,
  getProjects,
} from "../../services/projectService";

// ---------------------------------------------------------------------------
// Constants + helpers
// ---------------------------------------------------------------------------

// Must match the projects table CHECK constraints (database.sql)
const STATUSES = [
  "Planning",
  "In Development",
  "Testing",
  "Completed",
  "On Hold",
  "Cancelled",
];

const OPEN_STATUSES = [
  "Planning",
  "In Development",
  "Testing",
  "On Hold",
];

// Badge only has: success / warning / danger / info / neutral
const STATUS_TONE = {
  Planning: "neutral",
  "In Development": "info",
  Testing: "warning",
  Completed: "success",
  "On Hold": "warning",
  Cancelled: "danger",
};

// "2026-10-15" → "15 Oct 2026" (built from parts so timezone can't shift the day)
const formatDate = (yyyyMmDd) => {
  if (!yyyyMmDd) return "—";

  const [year, month, day] = String(yyyyMmDd)
    .slice(0, 10)
    .split("-")
    .map(Number);

  return new Date(year, month - 1, day).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

// Project code (P7); older API responses fall back to a UUID-based ID
const projectCode = (project) =>
  project.code || `PRJ-${String(project.uuid).slice(0, 6).toUpperCase()}`;

function ProgressBar({ value }) {
  return (
    <div className="flex items-center gap-2">
      <div
        className="h-2 w-24 overflow-hidden rounded-full bg-cm-border"
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`h-full rounded-full ${
            value === 100 ? "bg-green-600" : "bg-blue-600"
          }`}
          style={{ width: `${value}%` }}
        />
      </div>

      <span className="text-xs text-cm-text-muted">
        {value}%
      </span>
    </div>
  );
}

function DeadlineCell({ project }) {
  return (
    <div className="flex flex-col gap-1">
      <span>{formatDate(project.deadline)}</span>

      {project.isOverdue && (
        <Badge tone="danger">
          Overdue by {Math.abs(project.daysLeft)}d
        </Badge>
      )}

      {project.isDueSoon && (
        <Badge tone="warning">
          {project.daysLeft === 0
            ? "Due today"
            : `${project.daysLeft}d left`}
        </Badge>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Details panel (the 12 sections fill in as those modules get built)
// ---------------------------------------------------------------------------

const DETAIL_SECTIONS = [
  "Overview",
  "Client",
  "Team",
  "Technology",
  "Deployment",
  "Phases",
  "Modules / Features",
  "Tasks",
  "Testing",
  "Bugs",
  "Delivery",
];

function ProjectDetails({ project, onClose, onProgressChange }) {
  const filled = {
    Overview: project.description,
    Client: [
      project.client.name,
      project.client.email,
      project.coordinatorName &&
        `Coordinator: ${[
          project.coordinatorName,
          project.coordinatorPhone,
          project.coordinatorEmail,
        ]
          .filter(Boolean)
          .join(", ")}`,
    ]
      .filter(Boolean)
      .join(" · "),
    Team: project.projectLead
      ? `Lead: ${project.projectLead.fullName}`
      : null,
  };

  return (
    <section className="rounded-cm-lg border border-cm-border bg-cm-card p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs text-cm-text-muted">
            {projectCode(project)}
          </p>

          <h2 className="mt-1 text-lg font-semibold text-cm-text">
            {project.name}
          </h2>

          <p className="mt-1 text-sm text-cm-text-muted">
            {project.client.name} ·{" "}
            {project.projectLead?.fullName || "Unassigned"} ·{" "}
            {project.tier}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge tone={STATUS_TONE[project.status]}>
            {project.status}
          </Badge>

          <Button
            size="sm"
            variant="outline"
            onClick={onClose}
          >
            Close
          </Button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          [
            "Timeline",
            `${formatDate(project.startDate)} → ${formatDate(project.deadline)}`,
          ],
          ["Internal Deadline", formatDate(project.internalDeadline)],
          ["Technology", "Not configured"],
          ["Progress", `${project.progress}%`],
        ].map(([label, value]) => (
          <div
            key={label}
            className="rounded-lg border border-cm-border p-4"
          >
            <p className="text-xs text-cm-text-muted">
              {label}
            </p>

            <p className="mt-1 text-sm font-semibold text-cm-text">
              {value}
            </p>
          </div>
        ))}
      </div>

      {/* P8: client + internal statuses — tick to mark done */}
      <div className="mt-5">
        <p className="mb-3 text-sm font-medium text-cm-text">Statuses</p>
        <ProjectStatusPanel
          projectUuid={project.uuid}
          projectStatus={project.status}
          onProgressChange={onProgressChange}
        />
      </div>

      {/* P9: repositories, documents, credentials */}
      <div className="mt-5">
        <p className="mb-3 text-sm font-medium text-cm-text">Resources</p>
        <ProjectResourcesPanel projectUuid={project.uuid} />
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        {DETAIL_SECTIONS.map((item) => (
          <div
            key={item}
            className="rounded-lg border border-cm-border p-4"
          >
            <p className="text-sm font-medium text-cm-text">
              {item}
            </p>

            <p className="mt-1 text-xs text-cm-text-muted">
              {filled[item] ||
                `Project ${item.toLowerCase()} will appear here.`}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------


// The projects API is paged ({ projects, pagination }, max 100 per page).
// This page searches and filters in the browser, so load every page.
async function getAllProjects() {
  const all = [];

  for (let page = 1; page <= 10; page += 1) {
    const result = await getProjects({ page, limit: 100 });
    const rows = Array.isArray(result) ? result : result?.projects ?? [];
    all.push(...rows);

    const totalPages = Array.isArray(result) ? 1 : result?.pagination?.totalPages ?? 1;
    if (page >= totalPages) break;
  }

  return all;
}

function ProjectManagement() {
  const [projects, setProjects] = useState([]);
  const [options, setOptions] = useState({
    clients: [],
    projectLeads: [],
    projectTypes: [],
  });

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selected, setSelected] = useState(null);

  // Form: null (closed) | { mode: "create" } | { mode: "edit", project }
  const [form, setForm] = useState(null);
  const [formKey, setFormKey] = useState(0);

  const [confirmDeleteUuid, setConfirmDeleteUuid] = useState(null);
  const [deletingUuid, setDeletingUuid] = useState(null);

  useEffect(() => {
    let ignore = false;

    Promise.all([getAllProjects(), getProjectOptions()])
      .then(([projectList, optionData]) => {
        if (ignore) return;

        setProjects(projectList);
        setOptions(optionData);
        setLoadError(null);
      })
      .catch((error) => {
        if (!ignore) {
          setLoadError(
            getErrorMessage(error, "Couldn't load projects."),
          );
        }
      })
      .finally(() => {
        if (!ignore) {
          setIsLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  const reload = () => {
    setIsLoading(true);
    setLoadError(null);
    setReloadKey((key) => key + 1);
  };

  // P8: a status was ticked → show the new % without reloading the list
  const applyProgressChange = (uuid, { progress, clientProgress }) => {
    const patch = { clientProgress };
    if (progress !== undefined) patch.progress = progress;
    setProjects((list) =>
      list.map((item) => (item.uuid === uuid ? { ...item, ...patch } : item)),
    );
    setSelected((current) =>
      current?.uuid === uuid ? { ...current, ...patch } : current,
    );
  };

  const openForm = (next) => {
    setForm(next);
    setFormKey((key) => key + 1);
    setConfirmDeleteUuid(null);
  };

  const handleSaved = () => {
    setForm(null);
    setSelected(null);
    reload();
  };

  const handleDelete = async (project) => {
    if (confirmDeleteUuid !== project.uuid) {
      setConfirmDeleteUuid(project.uuid);
      return;
    }

    setDeletingUuid(project.uuid);

    try {
      await deleteProject(project.uuid);

      setProjects((prev) =>
        prev.filter((item) => item.uuid !== project.uuid),
      );

      if (selected?.uuid === project.uuid) {
        setSelected(null);
      }

      if (form?.project?.uuid === project.uuid) {
        setForm(null);
      }

      showToast.success(`Project "${project.name}" deleted.`);
    } catch (error) {
      showToast.error(
        getErrorMessage(error, "Couldn't delete project."),
      );
    } finally {
      setDeletingUuid(null);
      setConfirmDeleteUuid(null);
    }
  };

  const summary = useMemo(
    () => ({
      total: projects.length,
      active: projects.filter((p) =>
        OPEN_STATUSES.includes(p.status),
      ).length,
      completed: projects.filter(
        (p) => p.status === "Completed",
      ).length,
      overdue: projects.filter((p) => p.isOverdue).length,
    }),
    [projects],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return projects.filter((project) => {
      if (
        statusFilter !== "All" &&
        project.status !== statusFilter
      ) {
        return false;
      }

      if (!query) return true;

      return [
        project.name,
        project.code,
        project.projectType,
        project.coordinatorName,
        project.client.name,
        project.projectLead?.fullName,
        project.status,
        project.tier,
      ]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query));
    });
  }, [projects, search, statusFilter]);

  const columns = [
    {
      key: "id",
      header: "Code",
      render: (row) => (
        <span className="whitespace-nowrap text-xs text-cm-text-muted">
          {projectCode(row)}
        </span>
      ),
    },
    {
      key: "name",
      header: "Project",
      render: (row) => (
        <span className="font-medium text-cm-text">
          {row.name}
        </span>
      ),
    },
    {
      key: "client",
      header: "Client",
      render: (row) => row.client.name,
    },
    {
      key: "lead",
      header: "Project Lead",
      render: (row) =>
        row.projectLead?.fullName ?? (
          <span className="text-cm-text-muted">
            Unassigned
          </span>
        ),
    },
    {
      key: "tier",
      header: "Tier",
      render: (row) => row.tier,
    },
    {
      key: "deadline",
      header: "Deadline",
      render: (row) => <DeadlineCell project={row} />,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge tone={STATUS_TONE[row.status] ?? "neutral"}>
          {row.status}
        </Badge>
      ),
    },
    {
      key: "progress",
      header: "Progress",
      render: (row) => (
        <ProgressBar value={row.progress} />
      ),
    },
    {
      key: "actions",
      header: "",
      render: (row) => {
        const isConfirming = confirmDeleteUuid === row.uuid;

        return (
          <div className="flex justify-end gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setSelected(row)}
            >
              Details
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                openForm({
                  mode: "edit",
                  project: row,
                })
              }
            >
              Edit
            </Button>

            {row.canDelete && (
              <>
                {isConfirming && deletingUuid !== row.uuid && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setConfirmDeleteUuid(null)}
                  >
                    Keep
                  </Button>
                )}

                <Button
                  size="sm"
                  variant="danger"
                  loading={deletingUuid === row.uuid}
                  disabled={
                    deletingUuid !== null &&
                    deletingUuid !== row.uuid
                  }
                  onClick={() => handleDelete(row)}
                >
                  {isConfirming
                    ? "Confirm delete?"
                    : "Delete"}
                </Button>
              </>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* STANDARDIZED PAGE HEADER */}
      <div className="relative overflow-hidden rounded-[28px] border border-slate-800 bg-gradient-to-br from-[#080d25] via-[#0b1734] to-[#1b2052] px-6 py-7 shadow-[0_18px_45px_rgba(15,23,42,0.16)] sm:px-8 sm:py-8">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-8 -top-16 h-48 w-48 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute right-0 top-0 h-64 w-64 bg-blue-500/10 blur-3xl" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
          <div className="min-w-0">
            <span className="inline-flex items-center rounded-full border border-blue-300/20 bg-blue-400/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-blue-200">
              BUSINESS DEVELOPMENT
            </span>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-[34px]">
              Project Management
            </h1>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
              Manage projects, deadlines, planning, phases, tasks, testing and delivery status.
            </p>
          </div>

          <Button
            onClick={() =>
              form?.mode === "create"
                ? setForm(null)
                : openForm({ mode: "create" })
            }
          >
            {form?.mode === "create"
              ? "Close"
              : "Create Project"}
          </Button>
        </div>
      </div>

      {/* PROJECT SUMMARY CARDS */}
      {!loadError && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total Projects"
            value={isLoading ? "…" : summary.total}
            icon={<FolderKanban className="h-5 w-5" />}
          />

          <StatCard
            label="Active"
            value={isLoading ? "…" : summary.active}
            icon={<PlayCircle className="h-5 w-5" />}
            accent="purple"
          />

          <StatCard
            label="Completed"
            value={isLoading ? "…" : summary.completed}
            icon={<CheckCircle2 className="h-5 w-5" />}
            accent="success"
          />

          <StatCard
            label="Overdue"
            value={isLoading ? "…" : summary.overdue}
            icon={<AlertTriangle className="h-5 w-5" />}
            accent="warning"
          />
        </div>
      )}

      {/* CREATE / EDIT PROJECT MODAL */}
      {form && (
        <ProjectSetupForm
          key={formKey}
          editing={
            form.mode === "edit"
              ? form.project
              : null
          }
          options={options}
          statuses={STATUSES}
          onSaved={handleSaved}
          onCancel={() => setForm(null)}
        />
      )}

      {/* PROJECT DETAILS */}
      {selected && (
        <ProjectDetails
          project={selected}
          onClose={() => setSelected(null)}
          onProgressChange={(change) =>
            applyProgressChange(selected.uuid, change)
          }
        />
      )}

      {/* PROJECT TABLE / ERROR STATE */}
      {loadError ? (
        <div className="rounded-cm-lg border border-cm-border bg-cm-card">
          <ErrorState
            title="Couldn't load projects"
            description={loadError}
            onRetry={reload}
          />
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <TableSearch
              value={search}
              onChange={setSearch}
              placeholder="Search name, code, client, lead or status…"
            />

            <div
              className="flex flex-wrap gap-2"
              role="tablist"
              aria-label="Filter by status"
            >
              {["All", ...STATUSES].map((status) => (
                <button
                  key={status}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === status}
                  onClick={() => setStatusFilter(status)}
                  className={`rounded-full border px-3 py-1 text-sm transition-colors ${
                    statusFilter === status
                      ? "border-[#000052] bg-[#000052] text-white"
                      : "border-cm-border bg-cm-card text-cm-text hover:border-[#000052]/30"
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <DataTable
            columns={columns}
            rows={filtered.map((project) => ({
              ...project,
              id: project.uuid,
            }))}
            isLoading={isLoading}
            emptyMessage={
              search || statusFilter !== "All"
                ? "No projects match your filters."
                : "No projects yet — create the first one."
            }
          />
        </div>
      )}
    </div>
  );
}

export default ProjectManagement;
