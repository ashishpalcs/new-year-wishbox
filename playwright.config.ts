import { defineConfig, devices } from "@playwright/test";

const DATABASE_URL = "postgres://postgres:postgres@127.0.0.1:5477/postgres";
process.env.E2E_DATABASE_URL = DATABASE_URL;

// Uses its own in-memory database and port, never your real data. Run a build first.
export default defineConfig({
  testDir: "e2e",
  timeout: 45_000,
  use: {
    ...devices["Pixel 7"],
    channel: "chrome",
    baseURL: "http://localhost:3177",
    actionTimeout: 8_000,
    screenshot: "only-on-failure",
    // A pretend microphone, so that voice wishes can be recorded.
    permissions: ["microphone"],
    launchOptions: { args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] },
  },
  webServer: [
    { command: "node scripts/dev-db.mjs --memory", port: 5477, env: { DEV_DB_PORT: "5477" } },
    {
      command: "npx next start -p 3177",
      port: 3177,
      env: { DATABASE_URL, DB_POOL_SIZE: "1", APP_SECRET: "e2e-only-secret-e2e-only-secret-e2e" },
    },
  ],
});
