import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages serves the site from /sens-synth/; local dev stays at /.
export default defineConfig({
  base: process.env.BASE_PATH ?? "/",
  plugins: [react()],
});
