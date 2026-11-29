import {
  LayoutDashboard,
  FolderKanban,
  ClipboardList,
  Users,
  Layers3,
  Network,
  Workflow,
  ListChecks,
  KanbanSquare,
  Gauge,
  Bug,
  BookOpenCheck,
  Trophy,
} from "lucide-react";
import { ROLES } from "../constants/roles";

const ICONS = {
  bestPerformers: <Trophy aria-hidden="true" />,
  overview: <LayoutDashboard aria-hidden="true" />,
  projects: <FolderKanban aria-hidden="true" />,
  planning: <ClipboardList aria-hidden="true" />,
  team: <Users aria-hidden="true" />,
  technology: <Layers3 aria-hidden="true" />,
  er: <Network aria-hidden="true" />,
  flowchart: <Workflow aria-hidden="true" />,
  phases: <ListChecks aria-hidden="true" />,
  modules: <Layers3 aria-hidden="true" />,
  tasks: <ClipboardList aria-hidden="true" />,
  kanban: <KanbanSquare aria-hidden="true" />,
  progress: <Gauge aria-hidden="true" />,
  bugs: <Bug aria-hidden="true" />,
  sops: <BookOpenCheck aria-hidden="true" />,
};

const PROJECT_LEAD_NAV_SECTIONS = [
  {
    items: [
      {
        label: "Overview",
        path: "/project-lead/dashboard",
        icon: ICONS.overview,
      },
    ],
  },
  {
    title: "Project",
    items: [
      {
        label: "Assigned Projects",
        path: "/project-lead/projects",
        icon: ICONS.projects,
      },
      {
        label: "Project Planning",
        path: "/project-lead/planning",
        icon: ICONS.planning,
      },
      { label: "Team", path: "/project-lead/team", icon: ICONS.team },
      {
        label: "Technology Stack",
        path: "/project-lead/technology-stack",
        icon: ICONS.technology,
      },
      {
        label: "ERP / ER Diagram",
        path: "/project-lead/er-diagram",
        icon: ICONS.er,
      },
      {
        label: "Flowchart",
        path: "/project-lead/flowchart",
        icon: ICONS.flowchart,
      },
      {
        label: "Modules / Features",
        path: "/project-lead/modules-features",
        icon: ICONS.modules,
      },
      { label: "Phases", path: "/project-lead/phases", icon: ICONS.phases },
      { label: "Tasks", path: "/project-lead/tasks", icon: ICONS.tasks },
      { label: "Bugs", path: "/project-lead/bugs", icon: ICONS.bugs },
      {
        label: "Kanban Board",
        path: "/project-lead/kanban",
        icon: ICONS.kanban,
      },
      {
        label: "Project Progress",
        path: "/project-lead/progress",
        icon: ICONS.progress,
      },
      { label: "SOPs", path: "/project-lead/sops", icon: ICONS.sops },
      {
        label: "Best Performers",
        path: "/project-lead/best-performers",
        icon: ICONS.bestPerformers,
      },
    ],
  },
];

export const NAV_SECTIONS_BY_ROLE_PROJECT_LEAD = {
  [ROLES.PROJECT_LEAD ?? "project_lead"]: PROJECT_LEAD_NAV_SECTIONS,
};

export { PROJECT_LEAD_NAV_SECTIONS };
