import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // Relative asset paths so the build works on GitHub Pages project sites
  // (https://jayeskumar.github.io/pulsedeck-buildbreak/) as well as root hosts.
  base: "./",
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
  },
});
