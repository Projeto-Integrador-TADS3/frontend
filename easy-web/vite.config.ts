import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
// Por padrão a API roda em localhost:5000; API_PROXY aponta o servidor de desenvolvimento para outra (por exemplo, um ambiente de testes).
const apiTarget = process.env.API_PROXY ?? "http://localhost:5000";

export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: Number(process.env.PORT ?? 8080),
    hmr: {
      overlay: false,
    },
    proxy: {
      "/api": {
        target: apiTarget,
        changeOrigin: true,
      },
      // Tempo real (SignalR): negociação HTTP + WebSocket.
      "/hubs": {
        target: apiTarget,
        changeOrigin: true,
        ws: true,
      },
    },
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
