/* global process */
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, loadEnv } from "vite";

// HuskLedger frontend. Own port; /api is forwarded to the HuskLedger backend so the
// browser sees one origin (needed for session cookies). Same setup as AMPL_Packing_POC.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const port = Number(env.PORT || 5190);
  const target = (env.VITE_API_PROXY_TARGET || "http://localhost:8020").replace(/\/+$/, "");
  const proxy = {
    "/api": { target, changeOrigin: true },
    "/admin": { target, changeOrigin: true },
    "/static": { target, changeOrigin: true },
  };

  return {
    plugins: [react(), tailwindcss()],
    server: { port, strictPort: true, host: true, proxy },
    preview: { port, strictPort: true, host: true, proxy: { "/api": proxy["/api"] } },
  };
});
