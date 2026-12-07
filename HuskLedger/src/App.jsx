import { MotionConfig } from "motion/react";
import { ReactLenis } from "lenis/react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import AuthProvider from "./auth/AuthProvider";
import RequireAuth from "./auth/RequireAuth";
import AppShell from "./components/AppShell";
import Backdrop from "./components/Backdrop";
import LoginPage from "./pages/LoginPage";
import NotFoundPage from "./pages/NotFoundPage";
import TodayPage from "./pages/TodayPage";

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
              </Route>
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </AuthProvider>
        </BrowserRouter>
      </ReactLenis>
    </MotionConfig>
  );
}
