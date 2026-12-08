import { MotionConfig } from "motion/react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import AuthProvider from "./auth/AuthProvider";
import RequireAuth from "./auth/RequireAuth";
import { ROLES } from "./auth/roles";
import AppShell from "./components/AppShell";
import Backdrop from "./components/Backdrop";
import EntryPage from "./pages/EntryPage";
import LedgerPage from "./pages/LedgerPage";
import BoughtOutPage from "./pages/BoughtOutPage";
import MasterReportPage from "./pages/MasterReportPage";
import MillingUnitPage from "./pages/MillingUnitPage";
import LoginPage from "./pages/LoginPage";
import NotFoundPage from "./pages/NotFoundPage";
import TodayPage from "./pages/TodayPage";
import UsersPage from "./pages/UsersPage";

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
              <Route index element={<BoughtOutPage />} />
              <Route path="bought-out" element={<BoughtOutPage />} />
              <Route path="master" element={<MasterReportPage />} />
              <Route path="milling-unit" element={<MillingUnitPage />} />
              <Route path="today" element={<TodayPage />} />
              <Route path="ledger" element={<LedgerPage />} />
              <Route path="entries/new" element={<EntryPage />} />
              <Route
                path="users"
                element={
                  <RequireAuth roles={[ROLES.ADMIN]}>
                    <UsersPage />
                  </RequireAuth>
                }
              />
              <Route
                path="entries/:id/edit"
                element={
                  <RequireAuth roles={[ROLES.ADMIN]}>
                    <EntryPage />
                  </RequireAuth>
                }
              />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
