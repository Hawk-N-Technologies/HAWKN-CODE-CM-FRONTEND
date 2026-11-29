import { Navigate, Route, Routes } from "react-router-dom";
import Login from "../pages/auth/Login";
import NotFound from "../pages/NotFound";
import DashboardLayout from "../layouts/DashboardLayout";
import ProtectedRoutes from "./ProtectedRoutes";
import RoleRoute from "./RoleRoute";

import AdminDashboard from "../pages/admin/Dashboard";
import AdminCompanyProfile from "../pages/admin/CompanyProfile";
import AdminCompanyPolicies from "../pages/admin/CompanyPolicies";
import AdminRolesResponsibilities from "../pages/admin/RolesResponsibilities";
import AdminPeopleManagement from "../pages/admin/PeopleManagement";
import SOPs from "../pages/hr/SOPs";

import AdminHRMS from "../pages/admin/HRMS";
import AdminClientManagement from "../pages/admin/ClilentManagement";
import AdminProjectManagement from "../pages/admin/ProjectManagement";
import AdminOperations from "../pages/admin/Operations";
import AdminDeploymentPlanning from "../pages/admin/DeploymentPlanning";
import AdminDevelopmentMonitoring from "../pages/admin/DevelopmentMonitoring";
import AdminDeliveryHandover from "../pages/admin/DeliveryHandover";
import AdminNotifications from "../pages/admin/Notifications";

import HRAttendance from "../pages/hr/Attendance";
import HRDashboard from "../pages/hr/Dashboard";
import HREmployeeOnboarding from "../pages/hr/EmployeeOnboarding";
import HREmployeeHierarchy from "../pages/hr/EmployeeHierarchy";
import HRHoliday from "../pages/hr/Holiday";
import HREmployees from "../pages/hr/Employees";
import HRLeaveLOP from "../pages/hr/LeaveLOP";
import HRPayroll from "../pages/hr/Payroll";
import HRIncrements from "../pages/hr/Increments";
import HRInternshipProbation from "../pages/hr/InternshipProbation";
import HRNotifications from "../pages/hr/Notifications";

import BDDashboard from "../pages/bd/Dashboard";
import BDClient from "../pages/bd/ClilentManagement";
import BDNotifications from "../pages/bd/Notifications";

import { PROJECT_LEAD_NAV_SECTIONS } from "./projectLeadRouteConfig";

import ProjectLeadDashboard from "../pages/projectLead/Dashboard";
import AssignedProjects from "../pages/projectLead/AssignedProjects";
import ProjectPlanning from "../pages/projectLead/ProjectPlanning";
import Team from "../pages/projectLead/Team";
import TechnologyStack from "../pages/projectLead/TechnologyStack";
import ERDiagram from "../pages/projectLead/ERDiagram";
import Flowchart from "../pages/projectLead/Flowchart";
import Phases from "../pages/projectLead/Phases";
import ModulesFeatures from "../pages/projectLead/ModulesFeatures";
import Tasks from "../pages/projectLead/Tasks";
import KanbanBoard from "../pages/projectLead/KanbanBoard";
import ProjectProgress from "../pages/projectLead/ProjectProgress";

import { DEVELOPER_NAV_SECTIONS } from "./developerRouteConfig";
import Dashboard from "../pages/developer/Dashboard";
import MyProjects from "../pages/developer/MyProjects";
import ProjectsBoard from "../pages/developer/ProjectsBoard";
import MyTasks from "../pages/developer/MyTasks";
import DEVKanbanBoard from "../pages/developer/KanbanBoard";
import DevelopmentProgress from "../pages/developer/DevelopmentProgress";
import DeveloperTesting from "../pages/developer/DeveloperTesting";
import BugFixing from "../pages/developer/BugFixing";
import Notifications from "../pages/developer/Notifications";

import { TESTER_NAV_SECTIONS } from "./testerRouteConfig";
import TESTDashboard from "../pages/tester/Dashboard";
import TESTAssignedProjects from "../pages/tester/AssignedProjects";
import TestingQueue from "../pages/tester/TestingQueue";
import PhaseTesting from "../pages/tester/PhaseTesting";
import TesterIssues from "../pages/tester/Issues";
import TesterBugs from "../pages/tester/Bugs";
import Retesting from "../pages/tester/Retesting";
import ClientTesting from "../pages/tester/ClientTesting";
import BuildTesting from "../pages/tester/BuildTesting";
import FieldTraining from "../pages/tester/FieldTraining";

import ClientDashboard from "../pages/client/Dashboard";
import ClientBRD from "../pages/client/BRD";
import ClientBRDApproval from "../pages/client/BRDApproval";
import ClientBugs from "../pages/client/Bugs";
import ClientDelivery from "../pages/client/Delivery";
import ClientPhases from "../pages/client/Phases";
import ClientPhaseTesting from "../pages/client/PhaseTesting";
import ClientTraining from "../pages/client/Training";
import ClientProjectDetails from "../pages/client/ProjectDetails";
import ClientNotifications from "../pages/client/Notifications";
import TesterNotifications from "../pages/tester/Notifications";
import TesterDelivery from "../pages/tester/Delivery";
import {
  ADMIN_NAV_SECTIONS,
  HR_NAV_SECTIONS,
  BD_NAV_SECTIONS,
  CLIENT_NAV_SECTIONS,
} from "./routeConfig";
import { ROLES, ROLE_DASHBOARD_PATH } from "../constants/roles";
import { useAuth } from "../hooks/useAuth";
import AdminEmployeeHierarchy from "../pages/admin/EmployeeHierarchy";
import AttendanceMonthly from "../components/common/AttendanceMonthly";
import LeaveRequest from "../pages/hr/LeaveRequest";
import BRDUpload from "../pages/bd/BRDUpload";
import BDProjectManagement from "../pages/bd/ProjectManagement";
import AdminBRDApproval from "../pages/admin/AdminBRDApproval";
import ProjectLeadRoute from "./ProjectLeadRoute";
import BestPerformers from "../pages/common/BestPerformers";
import Bugs from "../pages/projectLead/Bugs";
import ManualAttendance from "../pages/hr/ManualAttendance";

function RootRedirect() {
  const { isAuthenticated, role } = useAuth();

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  const target =
    ROLE_DASHBOARD_PATH[role] ??
    (role === "hr" || role === ROLES.HR ? "/hr/dashboard" : "/login");

  return <Navigate to={target} replace />;
}

function AppRoutes() {
  const HR_ROLE = ROLES.HR ?? "hr";

  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<Login />} />

      <Route element={<ProtectedRoutes />}>
        <Route element={<RoleRoute allowedRoles={[ROLES.ADMIN]} />}>
          <Route element={<DashboardLayout sections={ADMIN_NAV_SECTIONS} />}>
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/best-performers" element={<BestPerformers />} />
            <Route
              path="/admin/company-profile"
              element={<AdminCompanyProfile />}
            />
            <Route
              path="/admin/company-policies"
              element={<AdminCompanyPolicies />}
            />
            <Route path="/admin/sops" element={<SOPs />} />
            <Route
              path="/admin/roles-responsibilities"
              element={<AdminRolesResponsibilities />}
            />
            <Route
              path="/admin/employee-hierarchy"
              element={<AdminEmployeeHierarchy />}
            />
            <Route
              path="/admin/people-management"
              element={<AdminPeopleManagement />}
            />
            <Route path="/admin/brd" element={<AdminBRDApproval />} />
            <Route path="/admin/hrms" element={<AdminHRMS />} />
            <Route path="/admin/clients" element={<AdminClientManagement />} />
            <Route
              path="/admin/projects"
              element={<AdminProjectManagement />}
            />
            <Route path="/admin/operations" element={<AdminOperations />} />
            <Route
              path="/admin/deployment"
              element={<AdminDeploymentPlanning />}
            />
            <Route
              path="/admin/development"
              element={<AdminDevelopmentMonitoring />}
            />
            <Route path="/admin/delivery" element={<AdminDeliveryHandover />} />
            <Route
              path="/admin/notifications"
              element={<AdminNotifications />}
            />
          </Route>
        </Route>

        <Route element={<RoleRoute allowedRoles={[HR_ROLE]} />}>
          <Route element={<DashboardLayout sections={HR_NAV_SECTIONS} />}>
            <Route path="/hr/dashboard" element={<HRDashboard />} />
            <Route path="/hr/best-performers" element={<BestPerformers />} />
            <Route path="/hr/employees" element={<HREmployees />} />
            <Route path="/hr/my-attendance" element={<AttendanceMonthly />} />
            <Route path="/hr/leave" element={<LeaveRequest />} />
            <Route
              path="/hr/manual-attendance"
              element={<ManualAttendance />}
            />

            <Route path="/hr/onboarding" element={<HREmployeeOnboarding />} />
            <Route path="/hr/attendance" element={<HRAttendance />} />
            <Route path="/hr/leave-lop" element={<HRLeaveLOP />} />
            <Route path="/hr/payroll" element={<HRPayroll />} />
            <Route path="/hr/holiday" element={<HRHoliday />} />
            <Route path="/hr/bonuses-increments" element={<HRIncrements />} />
            <Route
              path="/hr/internship-probation"
              element={<HRInternshipProbation />}
            />
            <Route
              path="/hr/employee-hierarchy"
              element={<HREmployeeHierarchy />}
            />
            <Route path="/hr/notifications" element={<HRNotifications />} />
            <Route path="/hr/sops" element={<SOPs />} />
          </Route>
        </Route>

        <Route element={<RoleRoute allowedRoles={[ROLES.BD]} />}>
          <Route element={<DashboardLayout sections={BD_NAV_SECTIONS} />}>
            <Route path="/bd/dashboard" element={<BDDashboard />} />
            <Route path="/bd/best-performers" element={<BestPerformers />} />
            <Route path="/bd/clients" element={<BDClient />} />
            <Route path="/bd/projects" element={<BDProjectManagement />} />
            <Route path="/bd/notifications" element={<BDNotifications />} />
            <Route path="/bd/sops" element={<SOPs />} />
            <Route path="/bd/my-attendance" element={<AttendanceMonthly />} />
            <Route path="/bd/leave" element={<LeaveRequest />} />
            <Route path="/bd/brd" element={<BRDUpload />} />
          </Route>
        </Route>

        {/* CLIENT ROUTES */}
        <Route element={<RoleRoute allowedRoles={[ROLES.CLIENT]} />}>
          <Route element={<DashboardLayout sections={CLIENT_NAV_SECTIONS} />}>
            <Route path="/client/dashboard" element={<ClientDashboard />} />
            <Route
              path="/client/project-details"
              element={<ClientProjectDetails />}
            />
            <Route path="/client/phases" element={<ClientPhases />} />
            <Route
              path="/client/phase-approval"
              element={<ClientPhaseTesting />}
            />
            {/* old link → new name */}
            <Route
              path="/client/phase-testing"
              element={<Navigate to="/client/phase-approval" replace />}
            />
            <Route path="/client/training" element={<ClientTraining />} />
            <Route path="/client/bugs" element={<ClientBugs />} />
            <Route path="/client/delivery" element={<ClientDelivery />} />
            <Route path="/client/brd" element={<ClientBRD />} />
            <Route
              path="/client/brd-approval"
              element={<ClientBRDApproval />}
            />
            <Route path="/client/notifications" element={<ClientNotifications />} />
          </Route>
        </Route>

        <Route
          element={
            <RoleRoute allowedRoles={[ROLES.DEVELOPER ?? "developer"]} />
          }
        >
          <Route
            element={<DashboardLayout sections={DEVELOPER_NAV_SECTIONS} />}
          >
            <Route path="/developer/dashboard" element={<Dashboard />} />
            <Route
              path="/developer/best-performers"
              element={<BestPerformers />}
            />
            <Route path="/developer/projects" element={<MyProjects />} />{" "}
            <Route
              path="/developer/all-projects"
              element={<ProjectsBoard />}
            />
            <Route
              path="/developer/my-attendance"
              element={<AttendanceMonthly />}
            />
            <Route path="/developer/tasks" element={<MyTasks />} />
            <Route path="/developer/kanban" element={<DEVKanbanBoard />} />
            <Route path="/developer/leave" element={<LeaveRequest />} />
            <Route
              path="/developer/progress"
              element={<DevelopmentProgress />}
            />
            <Route path="/developer/testing" element={<DeveloperTesting />} />
            <Route path="/developer/bugs" element={<BugFixing />} />
            <Route
              path="/developer/notifications"
              element={<Notifications />}
            />
            <Route path="/developer/sops" element={<SOPs />} />
          </Route>
        </Route>

        <Route
          element={<RoleRoute allowedRoles={[ROLES.TESTER ?? "tester"]} />}
        >
          <Route element={<DashboardLayout sections={TESTER_NAV_SECTIONS} />}>
            <Route path="/tester/dashboard" element={<TESTDashboard />} />
            <Route path="/tester/best-performers" element={<BestPerformers />} />
            <Route path="/tester/projects" element={<TESTAssignedProjects />} />
            <Route path="/tester/testing-queue" element={<TestingQueue />} />
            <Route path="/tester/phase-testing" element={<PhaseTesting />} />
            <Route path="/tester/leave" element={<LeaveRequest />} />

            <Route path="/tester/bugs" element={<TesterBugs />} />
            <Route path="/tester/issues" element={<TesterIssues />} />
            <Route path="/tester/attendance" element={<AttendanceMonthly />} />
            <Route path="/tester/notifications" element={<TesterNotifications />} />
            <Route path="/tester/sops" element={<SOPs />} />
            <Route path="/tester/retesting" element={<Retesting />} />
            <Route path="/tester/client-testing" element={<ClientTesting />} />
            <Route path="/tester/build-testing" element={<BuildTesting />} />
            <Route path="/tester/field-training" element={<FieldTraining />} />
            <Route path="/tester/delivery" element={<TesterDelivery />} />
          </Route>
        </Route>
      </Route>

      <Route element={<ProjectLeadRoute />}>
        <Route
          element={<DashboardLayout sections={PROJECT_LEAD_NAV_SECTIONS} />}
        >
          <Route
            path="/project-lead/dashboard"
            element={<ProjectLeadDashboard />}
          />
          <Route path="/project-lead/projects" element={<AssignedProjects />} />
          <Route
            path="/project-lead/best-performers"
            element={<BestPerformers />}
          />
          <Route path="/project-lead/planning" element={<ProjectPlanning />} />
          <Route path="/project-lead/team" element={<Team />} />
          <Route
            path="/project-lead/technology-stack"
            element={<TechnologyStack />}
          />
          <Route path="/project-lead/er-diagram" element={<ERDiagram />} />
          <Route path="/project-lead/flowchart" element={<Flowchart />} />
          <Route path="/project-lead/phases" element={<Phases />} />
          <Route path="/project-lead/sops" element={<SOPs />} />
          <Route path="/project-lead/bugs" element={<Bugs />} />

          <Route
            path="/project-lead/modules-features"
            element={<ModulesFeatures />}
          />
          <Route path="/project-lead/tasks" element={<Tasks />} />
          <Route path="/project-lead/kanban" element={<KanbanBoard />} />
          <Route path="/project-lead/progress" element={<ProjectProgress />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default AppRoutes;
