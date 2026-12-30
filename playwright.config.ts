import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  use: {
    baseURL: process.env.TEST_URL || "http://127.0.0.1:3000",
    launchOptions: {
      executablePath: process.env.TEST_BROWSER_PATH || undefined,
    },
    permissions: ["clipboard-read", "clipboard-write"],
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1366, height: 850 } } },
    { name: "phone", use: { viewport: { width: 390, height: 844 } } },
  ],
});
