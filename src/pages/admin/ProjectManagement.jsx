import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FolderKanban,
  PlayCircle,
  PencilLine,
  Plus,
  Eye,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import Button from "../../components/common/Button";
import Modal from "../../components/common/Modal";
import Badge from "../../components/common/Badge";
import Select from "../../components/common/Select";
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
  "Phase 1",
  "Phase 2",
  "Phase 3",
  "Brd Approval",
  "In Development",
  "Testing",
  "Completed",
  "On Hold",
  "Cancelled",
];
const OPEN_STATUSES = ["Planning", "In Development", "Testing", "On Hold"];
const PAGE_SIZES = [10, 25, 50, 100];
const SORT_OPTIONS = [
  { value: "createdAt:desc", label: "Newest first" },
  { value: "createdAt:asc", label: "Oldest first" },
  { value: "name:asc", label: "Project name A–Z" },
  { value: "name:desc", label: "Project name Z–A" },
  { value: "deadline:asc", label: "Deadline: earliest" },
  { value: "deadline:desc", label: "Deadline: latest" },
  { value: "status:asc", label: "Status A–Z" },
  { value: "progress:desc", label: "Progress: high to low" },
  { value: "progress:asc", label: "Progress: low to high" },
];

// Badge only has: success / warning / danger / info / neutral
const STATUS_TONE = {
  Planning: "neutral",
  "Phase 1": "info",
  "Phase 2": "info",
  "Phase 3": "info",
  "Brd Approval": "warning",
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
    <div className="flex min-w-[120px] items-center gap-3">
      <div
        className="h-2 w-full max-w-[100px] overflow-hidden rounded-full bg-slate-200"
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-300 ${
            value === 100 ? "bg-emerald-500" : "bg-blue-600"
          }`}
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="min-w-[34px] text-xs font-semibold tabular-nums text-slate-700">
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
        <Badge tone="danger">Overdue by {Math.abs(project.daysLeft)}d</Badge>
      )}
      {project.isDueSoon && (
        <Badge tone="warning">
          {project.daysLeft === 0 ? "Due today" : `${project.daysLeft}d left`}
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

function ProjectDetails({ project, onClose, onEdit, onProgressChange }) {
  const filled = {
    Overview: project.description,
    Client: [
      project.client?.name,
      project.client?.email,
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
    Team: project.projectLead ? `Lead: ${project.projectLead.fullName}` : null,
    Technology: project.projectType || null,
    Deployment: project.serverUrl || null,
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Project details"
      description="Project overview, ownership and delivery timeline."
      icon={Eye}
      eyebrow="PROJECT MANAGEMENT"
      size="xl"
    >
      <div className="max-h-[min(62vh,620px)] overflow-y-auto overscroll-contain bg-slate-50/70">
        <div className="bg-cm-navy-950 px-6 py-6 text-white sm:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-semibold tracking-wide text-white/55">
                {projectCode(project)}
              </p>
              <h3 className="mt-1 text-2xl font-bold tracking-tight">
                {project.name}
              </h3>
              <p className="mt-2 text-sm text-white/65">
                {project.client?.name || "No client"} ·{" "}
                {project.projectLead?.fullName || "Unassigned"} · {project.tier}
              </p>
            </div>
            <Badge tone={STATUS_TONE[project.status] ?? "neutral"}>
              {project.status}
            </Badge>
          </div>
          <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-white"
              style={{ width: `${project.progress}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-white/60">
            {project.progress}% complete
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3 bg-white p-5 sm:grid-cols-2 sm:p-8 lg:grid-cols-4">
          {[
            ["Start date", formatDate(project.startDate)],
            ["Client deadline", formatDate(project.deadline)],
            ["Internal deadline", formatDate(project.internalDeadline)],
            ["Project type", project.projectType || "Not specified"],
          ].map(([label, value]) => (
            <div
              key={label}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 transition-colors hover:bg-blue-50/50"
            >
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                {label}
              </p>
              <p className="mt-2 text-sm font-semibold text-slate-900">
                {value}
              </p>
            </div>
          ))}
        </div>
        {/* P8: client + internal statuses — tick to mark done */}
        <div className="bg-slate-50/70 px-5 pt-5 pb-3 sm:px-8">
          <h4 className="mb-3 text-sm font-bold text-slate-900">Statuses</h4>
          <ProjectStatusPanel
            projectUuid={project.uuid}
            projectStatus={project.status}
            onProgressChange={onProgressChange}
          />

          {/* P9: repositories, documents, credentials */}
          <h4 className="mb-3 mt-5 text-sm font-bold text-slate-900">Resources</h4>
          <ProjectResourcesPanel projectUuid={project.uuid} />
        </div>
        <div className="grid grid-cols-1 gap-3 bg-slate-50/70 px-5 pb-6 sm:grid-cols-2 sm:px-8">
          {DETAIL_SECTIONS.map((item) => (
            <div
              key={item}
              className="rounded-xl border border-slate-200 bg-white p-4 transition-shadow hover:shadow-sm"
            >
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                <p className="text-sm font-bold text-slate-900">{item}</p>
              </div>

              <p className="mt-3 break-words text-sm leading-6 text-slate-500">
                {filled[item] ||
                  `Project ${item.toLowerCase()} will appear here.`}
              </p>
            </div>
          ))}
        </div>
        <div className="sticky bottom-0 flex justify-end gap-3 border-t border-slate-200 bg-white/95 px-5 py-4 backdrop-blur sm:px-8">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button onClick={onEdit}>
            <PencilLine className="mr-2 h-4 w-4" />
            Edit project
          </Button>
        </div>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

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
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [sort, setSort] = useState("createdAt:desc");
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  });
  const [summaryData, setSummaryData] = useState(null);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(null);
  const [formKey, setFormKey] = useState(0);
  const [confirmDeleteUuid, setConfirmDeleteUuid] = useState(null);
  const [deletingUuid, setDeletingUuid] = useState(null);
  const [sortBy, sortOrder] = sort.split(":");

  // Debounce typing so each character does not trigger a separate API request.
  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 350);
    return () => window.clearTimeout(timeoutId);
  }, [search]);

  useEffect(() => {
    let ignore = false;
    setIsLoading(true);
    setLoadError(null);

    Promise.all([
      getProjects({
        page,
        limit,
        search: debouncedSearch,
        status: statusFilter === "All" ? "" : statusFilter,
        sortBy,
        sortOrder,
      }),
      getProjectOptions(),
    ])
      .then(([projectResult, optionData]) => {
        if (ignore) return;
        // Supports the standard { data: [...], pagination, summary } response,
        // plus the older array response while the API is being migrated.
        const rows = Array.isArray(projectResult)
          ? projectResult
          : Array.isArray(projectResult?.projects)
            ? projectResult.projects
            : Array.isArray(projectResult?.data)
              ? projectResult.data
              : Array.isArray(projectResult?.data?.projects)
                ? projectResult.data.projects
                : [];
        const meta =
          projectResult?.pagination || projectResult?.data?.pagination;
        const summary = projectResult?.summary || projectResult?.data?.summary;
        setProjects(rows);
        setPagination(
          meta || {
            page,
            limit,
            total: rows.length,
            totalPages: rows.length ? 1 : 0,
            hasNextPage: false,
            hasPreviousPage: false,
          },
        );
        if (meta?.page && Number(meta.page) !== page)
          setPage(Number(meta.page));
        setSummaryData(summary || null);
        setOptions(
          optionData || { clients: [], projectLeads: [], projectTypes: [] },
        );
      })
      .catch((error) => {
        if (!ignore)
          setLoadError(getErrorMessage(error, "Couldn't load projects."));
      })
      .finally(() => {
        if (!ignore) setIsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [
    reloadKey,
    page,
    limit,
    debouncedSearch,
    statusFilter,
    sortBy,
    sortOrder,
  ]);

  const reload = () => {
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
      showToast.success(`Project "${project.name}" deleted.`);
      // Reload server-side totals and keep pagination valid after deletion.
      if (projects.length === 1 && page > 1) setPage((current) => current - 1);
      else reload();
      if (selected?.uuid === project.uuid) setSelected(null);
      if (form?.project?.uuid === project.uuid) setForm(null);
    } catch (error) {
      showToast.error(getErrorMessage(error, "Couldn't delete project."));
    } finally {
      setDeletingUuid(null);
      setConfirmDeleteUuid(null);
    }
  };

  const summary = useMemo(
    () => ({
      total: summaryData?.total ?? pagination.total,
      active:
        summaryData?.active ??
        projects.filter((p) => OPEN_STATUSES.includes(p.status)).length,
      completed:
        summaryData?.completed ??
        projects.filter((p) => p.status === "Completed").length,
      overdue:
        summaryData?.overdue ?? projects.filter((p) => p.isOverdue).length,
    }),
    [summaryData, pagination.total, projects],
  );

  const columns = [
    {
      key: "id",
      header: "Code",
      render: (row) => (
        <span className="whitespace-nowrap text-xs text-cm-text-muted">{projectCode(row)}</span>
      ),
    },
    {
      key: "name",
      header: "Project",
      render: (row) => (
        <span className="font-semibold text-cm-navy-950">{row.name}</span>
      ),
    },
    {
      key: "client",
      header: "Client",
      render: (row) => row.client?.name || "—",
    },
    {
      key: "lead",
      header: "Project Lead",
      render: (row) =>
        row.projectLead?.fullName ?? (
          <span className="text-cm-text-muted">Unassigned</span>
        ),
    },
    { key: "tier", header: "Tier", render: (row) => row.tier },
    {
      key: "deadline",
      header: "Deadline",
      render: (row) => <DeadlineCell project={row} />,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge tone={STATUS_TONE[row.status] ?? "neutral"}>{row.status}</Badge>
      ),
    },
    {
      key: "progress",
      header: "Progress",
      render: (row) => <ProgressBar value={row.progress} />,
    },
    {
      key: "actions",
      header: "Actions",
      render: (row) => {
        const isConfirming = confirmDeleteUuid === row.uuid;
        return (
          <div className="flex min-w-max items-center justify-end gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setSelected(row)}
              aria-label={`View ${row.name}`}
            >
              <Eye className="mr-1.5 h-3.5 w-3.5" />
              View
            </Button>
            <Button
              size="sm"
              onClick={() => openForm({ mode: "edit", project: row })}
              aria-label={`Edit ${row.name}`}
            >
              <PencilLine className="mr-1.5 h-3.5 w-3.5" />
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
                  disabled={deletingUuid !== null && deletingUuid !== row.uuid}
                  onClick={() => handleDelete(row)}
                >
                  {isConfirming ? "Confirm delete?" : "Delete"}
                </Button>
              </>
            )}
          </div>
        );
      },
    },
  ];

  const firstRow = pagination.total === 0 ? 0 : (page - 1) * limit + 1;
  const lastRow = Math.min(page * limit, pagination.total);

  return (
    <div className="flex flex-col gap-6">
      <header className="relative overflow-hidden rounded-[28px] border border-slate-800 bg-gradient-to-br from-[#080d25] via-[#0b1734] to-[#1b2052] px-6 py-7 shadow-[0_18px_45px_rgba(15,23,42,0.16)] sm:px-8 sm:py-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border border-white/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-16 h-48 w-48 rounded-full border border-white/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-0 h-64 w-64 bg-blue-500/10 blur-3xl"
        />

        <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-blue-100">
              <FolderKanban className="h-6 w-6" />
            </div>

            <div className="min-w-0">
              <span className="inline-flex items-center rounded-full border border-blue-300/20 bg-blue-400/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-blue-200">
                ADMINISTRATION
              </span>

              <h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-[34px]">
                Project Management
              </h1>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
                Manage project planning, ownership, deadlines, progress and delivery.
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1.5 text-xs font-medium text-slate-200">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  Project workspace
                </span>

                <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3 py-1.5 text-xs font-medium text-slate-200">
                  <FolderKanban className="h-3.5 w-3.5 text-blue-200" />
                  {pagination.total} project records
                </span>
              </div>
            </div>
          </div>

          <div className="relative z-10 shrink-0">
            <Button
              onClick={() => openForm({ mode: "create" })}
              disabled={isLoading}
            >
              <Plus className="mr-2 h-4 w-4" />
              Create Project
            </Button>
          </div>
        </div>
      </header>

      {!loadError && (
        <section
          aria-label="Project statistics"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          <StatCard
            label="Total Projects"
            value={isLoading ? "…" : summary.total}
            icon={<FolderKanban className="h-5 w-5" />}
          />
          <StatCard
            label="Active Projects"
            value={isLoading ? "…" : summary.active}
            icon={<PlayCircle className="h-5 w-5" />}
            accent="purple"
          />
          <StatCard
            label="Completed Projects"
            value={isLoading ? "…" : summary.completed}
            icon={<CheckCircle2 className="h-5 w-5" />}
            accent="success"
          />
          <StatCard
            label="Overdue Projects"
            value={isLoading ? "…" : summary.overdue}
            icon={<AlertTriangle className="h-5 w-5" />}
            accent="warning"
          />
        </section>
      )}

      {form && (
        <ProjectSetupForm
          key={formKey}
          editing={form.mode === "edit" ? form.project : null}
          options={options}
          statuses={STATUSES}
          onSaved={handleSaved}
          onCancel={() => setForm(null)}
        />
      )}
      {selected && (
        <ProjectDetails
          project={selected}
          onClose={() => setSelected(null)}
          onProgressChange={(change) =>
            applyProgressChange(selected.uuid, change)
          }
          onEdit={() => {
            const project = selected;
            setSelected(null);
            openForm({ mode: "edit", project });
          }}
        />
      )}

      {loadError ? (
        <div className="rounded-cm-lg border border-cm-border bg-cm-card">
          <ErrorState
            title="Couldn't load projects"
            description={loadError}
            onRetry={reload}
          />
        </div>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 bg-slate-50/70 px-5 py-5 sm:px-6">
            <div>
              <h2 className="text-base font-bold tracking-tight text-slate-900">
                Projects
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {isLoading
                  ? "Updating project list…"
                  : `Showing ${firstRow}–${lastRow} of ${pagination.total} projects`}
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-3 border-b border-slate-200 bg-white px-5 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              <div className="w-full xl:w-64">
                <TableSearch
                  value={search}
                  onChange={(value) => {
                    setSearch(value);
                    setPage(1);
                  }}
                  placeholder="Search name, code, type, coordinator…"
                />
              </div>
              <Select
                name="statusFilter"
                label="Status"
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value);
                  setPage(1);
                }}
                options={[
                  { value: "All", label: "All statuses" },
                  ...STATUSES.map((value) => ({ value, label: value })),
                ]}
                containerClassName="w-full"
              />
              <Select
                name="sort"
                label="Sort by"
                value={sort}
                onChange={(event) => {
                  setSort(event.target.value);
                  setPage(1);
                }}
                options={SORT_OPTIONS}
                containerClassName="w-full"
              />
              <Select
                name="limit"
                label="Rows per page"
                value={String(limit)}
                onChange={(event) => {
                  setLimit(Number(event.target.value));
                  setPage(1);
                }}
                options={PAGE_SIZES.map((value) => ({
                  value: String(value),
                  label: String(value),
                }))}
                containerClassName="w-full"
              />
            </div>
          </div>

          <div className="w-full min-w-0">
            {isLoading ? (
              <DataTable
                columns={columns}
                rows={[]}
                isLoading
                emptyMessage="Loading projects..."
              />
            ) : projects.length > 0 ? (
              <DataTable
                columns={columns}
                paginate={false}
                rows={projects.map((project) => ({
                  ...project,
                  id: project.uuid,
                }))}
                isLoading={false}
                emptyMessage="No projects found."
              />
            ) : (
              <div
                className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-cm-border bg-cm-card px-6 py-10 text-center"
                role="status"
                aria-live="polite"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-cm-surface">
                  <FolderKanban
                    className="h-6 w-6 text-cm-text-muted"
                    aria-hidden="true"
                  />
                </div>

                <div className="space-y-1">
                  <h3 className="font-semibold text-cm-navy-950">
                    {search.trim() || statusFilter !== "All"
                      ? "No projects match your filters"
                      : "No projects yet"}
                  </h3>
                  <p className="max-w-md text-sm text-cm-text-muted">
                    {search.trim() || statusFilter !== "All"
                      ? "Try a different search term or change your filters."
                      : "Create a project to start managing delivery, deadlines, and progress."}
                  </p>
                </div>

                {(search.trim() || statusFilter !== "All") && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearch("");
                      setStatusFilter("All");
                      setPage(1);
                    }}
                  >
                    Clear filters
                  </Button>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-cm-text-muted">
              Page {pagination.totalPages ? page : 0} of{" "}
              {pagination.totalPages || 0}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={
                  isLoading ||
                  page <= 1 ||
                  (!pagination.hasPreviousPage && page <= 1)
                }
                onClick={() => setPage((current) => Math.max(1, current - 1))}
              >
                <ChevronLeft className="mr-1 h-4 w-4" />
                Previous
              </Button>
              <div className="flex items-center gap-1">
                {Array.from(
                  { length: Math.min(pagination.totalPages || 0, 5) },
                  (_, index) => {
                    const start = Math.max(
                      1,
                      Math.min(page - 2, (pagination.totalPages || 1) - 4),
                    );
                    const pageNumber = start + index;
                    return (
                      <button
                        key={pageNumber}
                        type="button"
                        onClick={() => setPage(pageNumber)}
                        aria-current={pageNumber === page ? "page" : undefined}
                        className={`h-9 min-w-9 rounded-lg border px-3 text-sm font-semibold transition ${pageNumber === page ? "border-cm-navy-950 bg-cm-navy-950 text-white" : "border-cm-border bg-white text-cm-text hover:bg-cm-surface"}`}
                      >
                        {pageNumber}
                      </button>
                    );
                  },
                )}
              </div>
              <Button
                variant="outline"
                size="sm"
                disabled={isLoading || page >= (pagination.totalPages || 1)}
                onClick={() =>
                  setPage((current) =>
                    Math.min(pagination.totalPages, current + 1),
                  )
                }
              >
                Next
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

export default ProjectManagement;
