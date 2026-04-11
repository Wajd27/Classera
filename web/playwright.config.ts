import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3001";

export default defineConfig({
    testDir: "./e2e",
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 1 : 0,
    use: {
        baseURL,
        ...devices["Desktop Chrome"],
    },
    webServer: {
        command: process.env.CI ? "npx next start -p 3001" : "npm run dev",
        url: baseURL,
        timeout: 180_000,
        reuseExistingServer: !process.env.CI,
        env: {
            ...process.env,
            NEXTAUTH_URL: process.env.NEXTAUTH_URL ?? baseURL,
        },
    },
});
