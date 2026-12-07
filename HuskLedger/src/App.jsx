import { MotionConfig } from "motion/react";
import { ReactLenis } from "lenis/react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import AuthProvider from "./auth/AuthProvider";
import RequireAuth from "./auth/RequireAuth";
import { ROLES } from "./auth/roles";
import AppShell from "./components/AppShell";
import Backdrop from "./components/Backdrop";
import EntryPage from "./pages/EntryPage";
import LedgerPage from "./pages/LedgerPage";
import LoginPage from "./pages/LoginPage";
import NotFoundPage from "./pages/NotFoundPage";
import TodayPage from "./pages/TodayPage";
import UsersPage from "./pages/UsersPage";

export default function App() {
  return (
    // Motion follows the OS "reduce motion" setting; Lenis gives the smooth scroll
    <MotionConfig reducedMotion="user">
      <ReactLenis root options={{ lerp: 0.1 }}>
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
      </ReactLenis>
    </MotionConfig>
  );
}
