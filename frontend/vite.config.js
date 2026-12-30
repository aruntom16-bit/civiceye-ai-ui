import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "https://whiny-glucose-doorstop.ngrok-free.dev/",
        changeOrigin: true,
      },
      "/media": {
        target: "https://whiny-glucose-doorstop.ngrok-free.dev/",
        changeOrigin: true,
      },
      "/health": {
        target: "https://whiny-glucose-doorstop.ngrok-free.dev/",
        changeOrigin: true,
      },
    },
  },
});
