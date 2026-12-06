import { defineConfig } from "vite";

export default defineConfig({
  root: "mockup",
  publicDir: "../public",
  server: { port: 5199, open: true },
});
