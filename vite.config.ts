import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "0.0.0.0",
    allowedHosts: true,
    port: 8080,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8787",
        changeOrigin: true,
        // An online preview shows the site inside another page. Browsers keep a sign-in cookie there only if it is marked for that:
        // once for browsers that share it with other tabs, once (Partitioned) for those that do not.
        configure: (proxy) => proxy.on("proxyRes", (response, request) => {
          const cookies = response.headers["set-cookie"];
          if (!cookies || !request.headers.origin?.startsWith("https://")) return;
          response.headers["set-cookie"] = cookies
            .map((cookie) => cookie.replace("SameSite=Lax", "SameSite=None; Secure"))
            .flatMap((cookie) => [cookie, `${cookie}; Partitioned`]);
        }),
      },
    },
    hmr: {
      overlay: false,
    },
  },
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime"],
  },
}));
