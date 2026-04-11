import { test, expect } from "@playwright/test";

test.describe("public smoke", () => {
    test("dashboard redirects to login when unauthenticated", async ({ page }) => {
        await page.goto("/dashboard");
        await expect(page).toHaveURL(/\/login/);
    });

    test("login page loads", async ({ page }) => {
        await page.goto("/login");
        await expect(page.getByLabel(/email/i)).toBeVisible();
        await expect(page.getByRole("button", { name: /^sign in$/i })).toBeVisible();
    });

    test("liveness endpoint", async ({ request }) => {
        const res = await request.get("/api/health");
        expect(res.ok()).toBeTruthy();
        const json = await res.json();
        expect(json.data?.status).toBe("ok");
        expect(json.data?.checks).toBe("live");
    });

    test("readiness endpoint", async ({ request }) => {
        const res = await request.get("/api/health/ready");
        expect(res.ok()).toBeTruthy();
        const json = await res.json();
        expect(json.data?.status).toBe("ok");
        expect(json.data?.database).toBe("connected");
    });
});
