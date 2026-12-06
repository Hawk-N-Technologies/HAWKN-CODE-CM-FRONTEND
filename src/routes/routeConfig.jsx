import {
  LayoutDashboard,
  Building2,
  FileText,
  CircleCheck,
  Users,
  UserRound,
  UserCog,
  UserPlus,
  CalendarCheck,
  CalendarDays,
  WalletCards,
  TrendingUp,
  GraduationCap,
  Network,
  ClipboardList,
  Bell,
  FolderKanban,
  Settings2,
  Rocket,
  Code2,
  Handshake,
  UsersRound,
  CalendarHeart,
  CalendarArrowDownIcon,
  NotebookIcon,
  TestTube2,
  Bug,
  Trophy,
} from "lucide-react";

import { ROLES } from "../constants/roles";
const ICONS = {
  overview: <LayoutDashboard aria-hidden="true" />,
  bestPerformers: <Trophy aria-hidden="true" />,
  company: <Building2 aria-hidden="true" />,
  policy: <FileText aria-hidden="true" />,
  roles: <UsersRound aria-hidden="true" />,
  sop: <CircleCheck aria-hidden="true" />,
  people: <Users aria-hidden="true" />,
  clients: <UserRound aria-hidden="true" />,
  hrms: <UserCog aria-hidden="true" />,
  employees: <Users aria-hidden="true" />,
  onboarding: <UserPlus aria-hidden="true" />,
  attendance: <CalendarCheck aria-hidden="true" />,
  leave: <CalendarDays aria-hidden="true" />,
  holiday: <CalendarHeart aria-hidden="true" />,
  payroll: <WalletCards aria-hidden="true" />,
  compensation: <TrendingUp aria-hidden="true" />,
  internship: <GraduationCap aria-hidden="true" />,
  hierarchy: <Network aria-hidden="true" />,
  checklist: <ClipboardList aria-hidden="true" />,
  notifications: <Bell aria-hidden="true" />,
  projects: <FolderKanban aria-hidden="true" />,
  operations: <Settings2 aria-hidden="true" />,
  deployment: <Rocket aria-hidden="true" />,
  development: <Code2 aria-hidden="true" />,
  delivery: <Handshake aria-hidden="true" />,
  leave: <CalendarArrowDownIcon aria-hidden="true" />,
  brd: <NotebookIcon aria-hidden="true" />,

  // Client
  approval: <CircleCheck aria-hidden="true" />,
  testing: <TestTube2 aria-hidden="true" />,
  bugs: <Bug aria-hidden="true" />,
};

const ADMIN_NAV_SECTIONS = [
  {
    items: [
      { label: "Overview", path: "/admin/dashboard", icon: ICONS.overview },
    ],
  },
  {
    title: "Company",
    items: [
      {
        label: "Company Profile",
        path: "/admin/company-profile",
        icon: ICONS.company,
      },
      {
        label: "Company Policies",
        path: "/admin/company-policies",
        icon: ICONS.policy,
      },
      {
        label: "Roles & Responsibilities",
        path: "/admin/roles-responsibilities",
        icon: ICONS.roles,
      },
      {
        label: "Employee Hierarchy",
        path: "/admin/employee-hierarchy",
        icon: ICONS.hierarchy,
      },
      {
        label: "People Management",
        path: "/admin/people-management",
        icon: ICONS.people,
      },
      { label: "HRMS", path: "/admin/hrms", icon: ICONS.hrms },
      {
        label: "Client Management",
        path: "/admin/clients",
        icon: ICONS.clients,
      },
      {
        label: "Project Management",
        path: "/admin/projects",
        icon: ICONS.projects,
      },
      {
        label: "BRD Approval",
        path: "/admin/brd",
        icon: ICONS.brd,
      },
      { label: "SOPs", path: "/admin/sops", icon: ICONS.sop },
      {
        label: "Best Performers",
        path: "/admin/best-performers",
        icon: ICONS.bestPerformers,
      },
      {
        label: "Operations",
        path: "/admin/operations",
        icon: ICONS.operations,
      },
      {
        label: "Deployment Planning",
        path: "/admin/deployment",
        icon: ICONS.deployment,
      },
      {
        label: "Development Monitoring",
        path: "/admin/development",
        icon: ICONS.development,
      },
      {
        label: "Delivery & Handover",
        path: "/admin/delivery",
        icon: ICONS.delivery,
      },
      {
        label: "Notifications",
        path: "/admin/notifications",
        icon: ICONS.notifications,
      },
    ],
  },
];

const HR_NAV_SECTIONS = [
  {
    items: [{ label: "Overview", path: "/hr/dashboard", icon: ICONS.overview }],
  },
  {
    title: "HR Management",
    items: [
      { label: "Employees", path: "/hr/employees", icon: ICONS.employees },
      {
        label: "Employee Onboarding",
        path: "/hr/onboarding",
        icon: ICONS.onboarding,
      },
      { label: "Leave & LOP", path: "/hr/leave-lop", icon: ICONS.leave },
      { label: "Holiday", path: "/hr/holiday", icon: ICONS.holiday },
      { label: "Payroll", path: "/hr/payroll", icon: ICONS.payroll },
      {
        label: "Manual Attendance",
        path: "/hr/manual-attendance",
        icon: ICONS.attendance,
      },
      {
        label: "Bonuses & Increments",
        path: "/hr/bonuses-increments",
        icon: ICONS.compensation,
      },
      {
        label: "Internship / Probation",
        path: "/hr/internship-probation",
        icon: ICONS.internship,
      },
      {
        label: "Employee Hierarchy",
        path: "/hr/employee-hierarchy",
        icon: ICONS.hierarchy,
      },
      { label: "SOPs", path: "/hr/sops", icon: ICONS.sop },
      {
        label: "Best Performers",
        path: "/hr/best-performers",
        icon: ICONS.bestPerformers,
      },
      {
        label: "Notifications",
        path: "/hr/notifications",
        icon: ICONS.notifications,
      },

      {
        label: "My Attendance",
        path: "/hr/my-attendance",
        icon: ICONS.attendance,
      },
      {
        label: "My Leaves",
        path: "/hr/leave",
        icon: ICONS.leave,
      },
      { label: "History", path: "/hr/attendance", icon: ICONS.attendance },
    ],
  },
];

const BD_NAV_SECTIONS = [
  {
    items: [{ label: "Overview", path: "/bd/dashboard", icon: ICONS.overview }],
  },
  {
    title: "BDE Management",
    items: [
      { label: "Clients", path: "/bd/clients", icon: ICONS.clients },
      { label: "Projects", path: "/bd/projects", icon: ICONS.projects },
      { label: "BRD", path: "/bd/brd", icon: ICONS.brd },
      { label: "SOPs", path: "/bd/sops", icon: ICONS.sop },
      {
        label: "Best Performers",
        path: "/bd/best-performers",
        icon: ICONS.bestPerformers,
      },
      {
        label: "Notifications",
        path: "/bd/notifications",
        icon: ICONS.notifications,
      },
      {
        label: "My Attendance",
        path: "/bd/my-attendance",
        icon: ICONS.attendance,
      },
      {
        label: "My Leaves",
        path: "/bd/leave",
        icon: ICONS.leave,
      },
    ],
  },
];

const CLIENT_NAV_SECTIONS = [
  {
    items: [
      {
        label: "Overview",
        path: "/client/dashboard",
        icon: ICONS.overview,
      },
    ],
  },
  {
    title: "Project",
    items: [
      {
        label: "Project Details",
        path: "/client/project-details",
        icon: ICONS.projects,
      },
      // {
      //   label: "Phases",
      //   path: "/client/phases",
      //   icon: ICONS.checklist,
      // },
      {
        label: "Phase Approval",
        path: "/client/phase-approval",
        icon: ICONS.testing,
      },
      {
        label: "Bugs",
        path: "/client/bugs",
        icon: ICONS.bugs,
      },
      {
        label: "Delivery",
        path: "/client/delivery",
        icon: ICONS.delivery,
      },
      {
        label: "Training",
        path: "/client/training",
        icon: ICONS.internship,
      },
    ],
  },
  {
    title: "Requirements",
    items: [
      // {
      //   label: "BRD",
      //   path: "/client/brd",
      //   icon: ICONS.brd,
      // },
      {
        label: "BRD Approval",
        path: "/client/brd-approval",
        icon: ICONS.approval,
      },
    ],
  },
  {
    items: [
      {
        label: "Notifications",
        path: "/client/notifications",
        icon: ICONS.notifications,
      },
    ],
  },
];

// CEO: every Admin page, then the HR pages Admin doesn't already have
// (SOPs, Best Performers, Notifications and Employee Hierarchy appear once)
const HR_PATHS_ALSO_IN_ADMIN = new Set([
  "/hr/sops",
  "/hr/best-performers",
  "/hr/notifications",
  "/hr/employee-hierarchy",
]);

const CEO_NAV_SECTIONS = [
  ...ADMIN_NAV_SECTIONS,
  {
    title: "HR Management",
    items: [
      { label: "HR Overview", path: "/hr/dashboard", icon: ICONS.hrms },
      ...HR_NAV_SECTIONS.flatMap((section) => section.items).filter(
        (item) =>
          item.path !== "/hr/dashboard" && !HR_PATHS_ALSO_IN_ADMIN.has(item.path),
      ),
    ],
  },
];

export const NAV_SECTIONS_BY_ROLE = {
  [ROLES.ADMIN]: ADMIN_NAV_SECTIONS,
  [ROLES.HR ?? "hr"]: HR_NAV_SECTIONS,
  [ROLES.BD]: BD_NAV_SECTIONS,
  [ROLES.CLIENT]: CLIENT_NAV_SECTIONS,
  [ROLES.CEO]: CEO_NAV_SECTIONS,
};

export {
  ADMIN_NAV_SECTIONS,
  HR_NAV_SECTIONS,
  BD_NAV_SECTIONS,
  CLIENT_NAV_SECTIONS,
  CEO_NAV_SECTIONS,
};
