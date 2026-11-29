import { useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Eye,
  LayoutGrid,
  Search,
  UserRound,
  Users,
} from "lucide-react";
import PageHeader from "../../components/layout/PageHeader";
import Modal from "../../components/common/Modal";
import Loader from "../../components/common/Loader";
import ErrorState from "../../components/common/ErrorState";
import { getProjectsBoard } from "../../services/developerBoardService";
import { getErrorMessage } from "../../services/developerProjectService";

/**
 * Developer → All Projects (P8, read-only).
 * Every running project: status, % completed, who's involved.
 * "View" opens the project's details. No editing here.
 */

const PAGE_SIZE = 9;

const SCOPES = [
  { value: "ongoing", label: "Ongoing" },
  { value: "all", label: "All projects" },
];

const formatDate = (value) => {
  if (!value) return "Not set";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "Not set";
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// "Tej, Abhi, Riya +2"
function membersLine(members, max = 3) {
  if (!members.length) return "No one assigned yet";
  const firstNames = members.map((member) => member.name.split(" ")[0]);
  const shown = firstNames.slice(0, max).join(", ");
  return members.length > max ? `${shown} +${members.length - max}` : shown;
}

function ProgressBar({ value }) {
  const percent = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div
      className="h-2 overflow-hidden rounded-full bg-slate-100"
      role="progressbar"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label="Completed"
    >
      <div
        className="h-full rounded-full bg-blue-600 transition-all"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

function StatusPill({ status }) {
  const done = status === "Completed";
  return (
    <span
      className={[
        "inline-flex max-w-full items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset",
        done
          ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20"
          : "bg-blue-50 text-blue-700 ring-blue-600/20",
      ].join(" ")}
      title={status}
    >
      <span className="truncate">{status || "Not set"}</span>
    </span>
  );
}

function ProjectCard({ project, onView }) {
  return (
    <article className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="min-w-0">
        <p className="text-[11px] font-semibold tracking-wide text-slate-400">
          {project.code}
        </p>
        <h3 className="mt-1 truncate text-base font-bold text-slate-900" title={project.name}>
          {project.name}
        </h3>
      </div>

      <div className="mt-3">
        <StatusPill status={project.status} />
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="font-medium text-slate-500">Completed</span>
          <span className="font-bold text-slate-900">{project.progress}%</span>
        </div>
        <ProgressBar value={project.progress} />
      </div>

      <div className="mt-4 flex items-end justify-between gap-3 border-t border-slate-100 pt-4">
        <p className="flex min-w-0 items-center gap-1.5 text-xs text-slate-500">
          <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{membersLine(project.members)}</span>
        </p>
        <button
          type="button"
          onClick={onView}
          aria-label={`View ${project.name}`}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          View
        </button>
      </div>
    </article>
  );
}

function DetailRow({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">{label}</p>
        <div className="mt-1 text-sm font-semibold text-slate-900">{children}</div>
      </div>
    </div>
  );
}

function ProjectPopup({ project, onClose }) {
  return (
    <Modal
      open
      onClose={onClose}
      title={project.name}
      description={`Project code ${project.code}`}
      icon={LayoutGrid}
      eyebrow="PROJECTS"
      size="lg"
    >
      <div className="flex flex-col gap-4 px-5 py-6 sm:px-8">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-2 flex items-center justify-between gap-3">
            <StatusPill status={project.status} />
            <span className="text-sm font-bold text-slate-900">{project.progress}% completed</span>
          </div>
          <ProgressBar value={project.progress} />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <DetailRow icon={UserRound} label="Project lead">
            {project.projectLead || "Not assigned"}
          </DetailRow>
          <DetailRow icon={CalendarDays} label="Deadline">
            <span className={project.isOverdue ? "text-red-600" : undefined}>
              {formatDate(project.deadline)}
              {project.isOverdue ? " · Overdue" : ""}
            </span>
          </DetailRow>
        </div>

        <DetailRow icon={Users} label={`Who's involved (${project.members.length})`}>
          {project.members.length ? (
            <ul className="mt-1 flex flex-col gap-1.5">
              {project.members.map((member) => (
                <li key={`${member.role}-${member.name}`} className="flex items-center justify-between gap-3">
                  <span className="truncate">{member.name}</span>
                  <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-slate-500 ring-1 ring-slate-200">
                    {member.role}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <span className="font-normal text-slate-500">No one assigned yet</span>
          )}
        </DetailRow>
      </div>

      <div className="flex justify-end border-t border-slate-200 bg-white px-5 py-4 sm:px-8">
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Close
        </button>
      </div>
    </Modal>
  );
}

export default function ProjectsBoard() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [scope, setScope] = useState("ongoing");
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [data, setData] = useState({ projects: [], pagination: null });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [viewing, setViewing] = useState(null);

  // Wait until typing stops, then search from page 1 (only if it changed)
  const lastSearch = useRef("");
  useEffect(() => {
    const timer = setTimeout(() => {
      const next = search.trim();
      if (next === lastSearch.current) return;
      lastSearch.current = next;
      setIsLoading(true);
      setPage(1);
      setDebouncedSearch(next);
    }, 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;

    getProjectsBoard({ search: debouncedSearch, page, limit: PAGE_SIZE, scope })
      .then((result) => {
        if (!active) return;
        setData(result);
        setError(null);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, "Couldn't load the projects."));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [debouncedSearch, page, scope, reloadKey]);

  const pagination = data.pagination;
  const total = pagination?.total ?? 0;

  const changeScope = (value) => {
    if (value === scope) return;
    setIsLoading(true);
    setScope(value);
    setPage(1);
  };

  const goToPage = (next) => {
    setIsLoading(true);
    setPage(next);
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="DEVELOPMENT"
        title="All Projects"
        description="Every running project at a glance: status, how far along it is, and who's working on it."
        icon={LayoutGrid}
      />

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="text-base font-bold text-slate-900">Projects</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {isLoading ? "Loading…" : `${total} project${total === 1 ? "" : "s"}`}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1" role="group" aria-label="Which projects">
              {SCOPES.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={scope === option.value}
                  onClick={() => changeScope(option.value)}
                  className={[
                    "rounded-lg px-3 py-1.5 text-xs font-semibold transition",
                    scope === option.value
                      ? "bg-cm-navy-950 text-white"
                      : "text-slate-600 hover:bg-slate-100",
                  ].join(" ")}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <label className="relative block">
              <span className="sr-only">Search projects</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name or code…"
                className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm focus:border-cm-focus focus:outline-none focus:ring-2 focus:ring-cm-focus/30 sm:w-64"
              />
            </label>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          {error ? (
            <ErrorState
              title="Couldn't load projects"
              description={error}
              onRetry={() => {
                setIsLoading(true);
                setReloadKey((key) => key + 1);
              }}
            />
          ) : isLoading ? (
            <Loader label="Loading projects..." />
          ) : data.projects.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-12 text-center">
              <LayoutGrid className="h-8 w-8 text-slate-300" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-700">No projects found</p>
              <p className="max-w-xs text-sm text-slate-500">
                {debouncedSearch
                  ? "Try a different name or code."
                  : scope === "ongoing"
                    ? "There are no ongoing projects right now."
                    : "No projects have been created yet."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {data.projects.map((project) => (
                <ProjectCard key={project.uuid} project={project} onView={() => setViewing(project)} />
              ))}
            </div>
          )}
        </div>

        {pagination && pagination.totalPages > 1 && !error && (
          <div className="flex items-center justify-between gap-3 border-t border-slate-200 px-5 py-4 sm:px-6">
            <p className="text-xs text-slate-500">
              Page {pagination.page} of {pagination.totalPages}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => goToPage(page - 1)}
                disabled={!pagination.hasPreviousPage || isLoading}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Previous
              </button>
              <button
                type="button"
                onClick={() => goToPage(page + 1)}
                disabled={!pagination.hasNextPage || isLoading}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </section>

      {viewing && <ProjectPopup project={viewing} onClose={() => setViewing(null)} />}
    </div>
  );
}
