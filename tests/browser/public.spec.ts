import { expect, test } from "@playwright/test";

test("landing page works at the configured viewport and links to both signup roles", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("From first pitch to due diligence.");
  await expect(page.getByText("Sample data", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Start as a founder" })).toHaveAttribute("href", "/register?role=founder");
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
  expect(fits).toBe(true);
  await page.getByRole("link", { name: "Join as an investor" }).click();
  await expect(page.getByRole("radio", { name: /Invest/ })).toBeChecked();
  expect(errors).toEqual([]);
});

test("signup falls back to founder for unknown roles and validates form fields", async ({ page }) => {
  await page.goto("/register?role=unknown");
  await expect(page.getByRole("radio", { name: /Raise Funding/ })).toBeChecked();
  await page.getByLabel("Full Name").fill("A");
  await page.getByLabel("Email Address").fill("founder@example.test");
  await page.getByLabel("Password", { exact: true }).fill("weak");
  await page.getByRole("button", { name: "Create Free Account" }).click();
  await expect(page.getByText("Name must be at least 2 characters")).toBeVisible();
  await expect(page.getByText("Password must be at least 8 characters")).toBeVisible();
});

test("recruiter demo supports all three roles on desktop and mobile", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await page.getByRole("link", { name: "Explore the demo" }).click();
  await expect(page.getByRole("heading", { name: "Sample fundraising workspace" })).toBeVisible();
  await page.getByLabel("Filter by funding stage").selectOption("Pre-seed");
  const companies = page.getByRole("list", { name: "Sample companies" });
  await expect(companies.getByRole("listitem")).toHaveCount(1);
  await expect(companies.getByRole("button", { name: /LedgerLane/ })).toBeVisible();
  await page.getByRole("button", { name: "Shortlist", exact: true }).click();
  await expect(page.getByRole("button", { name: "Shortlisted", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Founder", exact: true }).click();
  await page.getByRole("checkbox", { name: "Attach the sample pitch outline" }).check();
  await expect(page.getByRole("status")).toHaveText("3 of 4 steps completed");
  await page.getByRole("button", { name: "Reviewer", exact: true }).click();
  await page.getByRole("radio", { name: "Recommend approval" }).check();
  await expect(page.getByRole("status")).toHaveText("Demo recommendation saved");
  await page.getByRole("button", { name: "Investor", exact: true }).click();
  await expect(page.getByRole("button", { name: "Shortlisted", exact: true })).toBeVisible();

  await page.emulateMedia({ colorScheme: "light" });
  await expect(page.locator("html")).toHaveClass(/\blight\b/);
  await page.getByRole("button", { name: "Toggle color theme" }).click();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("link", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/);
  expect(errors).toEqual([]);
});

test("signed-out visitors are redirected from role pages and password reset", async ({ page }) => {
  await page.goto("/dashboard/super-admin/users");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page.getByRole("heading", { name: "Reset password" })).toBeVisible();
  await page.goto("/reset-password");
  await expect(page).toHaveURL(/\/forgot-password/);
});

test("one-click demo needs no credentials and grants no private session", async ({ page, context }) => {
  await page.goto("/login");
  await page.getByRole("link", { name: "Continue as demo user" }).click();
  await expect(page.getByRole("heading", { name: "Sample fundraising workspace" })).toBeVisible();
  expect((await context.cookies()).some(({ name }) => /^sb-.*-auth-token/.test(name))).toBe(false);
  expect((await context.request.get("/api/notifications")).status()).toBe(401);
  await page.goto("/dashboard/investor");
  await expect(page).toHaveURL(/\/login$/);
  await page.getByRole("link", { name: "Continue as demo user" }).click();
  await page.getByRole("link", { name: "Exit demo" }).click();
  await expect(page.getByRole("heading", { name: "From first pitch to due diligence." })).toBeVisible();
});

test("public policy pages and SEO endpoints resolve", async ({ page, request }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Privacy", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Privacy", exact: true })).toBeVisible();
  await page.goto("/terms");
  await expect(page.getByRole("heading", { name: "Terms of use", exact: true })).toBeVisible();
  expect((await request.get("/robots.txt")).ok()).toBeTruthy();
  expect((await request.get("/sitemap.xml")).ok()).toBeTruthy();
});

test("protected API routes require authentication", async ({ request }) => {
  for (const path of ["/api/pitch/analyze", "/api/pitch/restore", "/api/conversations", "/api/matchmaking", "/api/health-score"]) {
    expect((await request.post(path, { data: {} })).status(), path).toBe(401);
  }
  for (const path of ["/api/kyc/signed-url", "/api/notifications", "/api/connections", "/api/cron/event-reminders"]) {
    expect((await request.get(path)).status(), path).toBe(401);
  }
  const callback = await request.get("/api/auth/callback?type=recovery", { maxRedirects: 0 });
  expect(callback.status()).toBe(307);
  expect(new URL(callback.headers().location).pathname).toBe("/forgot-password");
});
