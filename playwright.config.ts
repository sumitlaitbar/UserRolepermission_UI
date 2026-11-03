// import { defineConfig, devices } from "@playwright/test";

// const PORT = 3000;
// const BASE_URL = process.env.E2E_BASE_URL ?? `http://localhost:${PORT}`;
// // Captured once by hand via `node e2e/capture-auth.mjs` — see e2e/README.md.
// // Real cookie-based SSO session; there's no scriptable username/password
// // form to drive directly, so tests reuse this instead of logging in per run.
// const STORAGE_STATE = process.env.E2E_STORAGE_STATE ?? "e2e/.auth/user.json";

// export default defineConfig({
//   testDir: "./e2e",
//   fullyParallel: true,
//   forbidOnly: !!process.env.CI,
//   retries: process.env.CI ? 2 : 0,
//   reporter: "html",
//   use: {
//     baseURL: BASE_URL,
//     trace: "on-first-retry",
//     storageState: STORAGE_STATE,
//   },
//   projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
//   // Reuses a dev server you already have running (npm run dev) instead of
//   // starting a second one, so there's exactly one source of the env vars
//   // (.env.local) and backend connectivity it needs.
//   webServer: process.env.E2E_BASE_URL
//     ? undefined
//     : {
//         command: "npm run dev",
//         url: BASE_URL,
//         reuseExistingServer: true,
//         timeout: 120_000,
//       },
// });
