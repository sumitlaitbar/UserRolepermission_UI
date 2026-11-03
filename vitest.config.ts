import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    globals: true,
    css: true,
    // lib/Common and lib/Elements are shared submodules — their own code is
    // out of scope for this project's test suite (no test files should live
    // there, and no test here should import from inside them).
    exclude: ["node_modules", ".next", "e2e", "lib/Common/**", "lib/Elements/**"],
  },
});
