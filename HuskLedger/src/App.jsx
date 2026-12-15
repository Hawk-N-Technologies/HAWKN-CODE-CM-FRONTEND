import { MotionConfig } from "motion/react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AuthProvider from "./auth/AuthProvider";
import RequireAuth from "./auth/RequireAuth";
import { ROLES } from "./auth/roles";
import AppShell from "./components/AppShell";
import Backdrop from "./components/Backdrop";
import { AREAS } from "./constants/locations";
import AreaPage from "./pages/AreaPage";
import ConsumptionReportPage from "./pages/ConsumptionReportPage";
import { EditEntryPage, NewEntryPage, OldNewEntryRedirect } from "./pages/EntryPage";
import LoginPage from "./pages/LoginPage";
import NotFoundPage from "./pages/NotFoundPage";
import ReportPage from "./pages/ReportPage";
import TodayPage from "./pages/TodayPage";
import UsersPage from "./pages/UsersPage";

// Addresses used before P8, so old bookmarks still land on the right page
const OLD = { "bought-out": "/yard", "milling-unit": "/milling", master: "/report", ledger: "/yard", today: "/" };

export default function App() {
  return (
    // Blur-in reveals only; they follow the OS "reduce motion" setting
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AuthProvider>
          <Backdrop />
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              element={
                <RequireAuth>
                  <AppShell />
                </RequireAuth>
              }
            >
              <Route index element={<TodayPage />} />
              {AREAS.map((a) => [
                <Route key={a.key} path={a.path.slice(1)} element={<AreaPage key={a.key} area={a.key} />} />,
                <Route key={`${a.key}-new`} path={`${a.path.slice(1)}/new`} element={<NewEntryPage area={a.key} />} />,
              ])}
              <Route path="report" element={<ReportPage />} />
              <Route path="report/consumption" element={<ConsumptionReportPage />} />
              <Route path="entries/new" element={<OldNewEntryRedirect />} />
              <Route path="entries/:id/edit" element={<EditEntryPage />} />
              <Route
                path="users"
                element={
                  <RequireAuth roles={[ROLES.ADMIN]}>
                    <UsersPage />
                  </RequireAuth>
                }
              />
              {Object.entries(OLD).map(([from, to]) => (
                <Route key={from} path={from} element={<Navigate to={to} replace />} />
              ))}
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
