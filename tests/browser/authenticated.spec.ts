import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

const localSupabase = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.PLAYWRIGHT_SUPABASE_SERVICE_KEY;
const localBackend = Boolean(localSupabase && serviceKey &&
  ["localhost", "127.0.0.1", "[::1]"].includes(new URL(localSupabase).hostname));

test.skip(!localBackend, "Run with local Supabase and a test service key.");

const workspaces = [
  { role: "founder", route: "founder", heading: "Welcome to StartupMinds" },
  { role: "investor", route: "investor", heading: "Welcome, Investor" },
  { role: "reviewer", route: "reviewer", heading: "Reviewer Dashboard" },
  { role: "sub_admin", route: "admin", heading: "Admin Control Center" },
  { role: "super_admin", route: "super-admin", heading: "Super Admin" },
] as const;

for (const workspace of workspaces) {
  test(`${workspace.role} can sign in and reach their workspace`, async ({ page }) => {
    const supabase = createClient(localSupabase!, serviceKey!, { auth: { persistSession: false } });
    const email = `${workspace.role}-${randomUUID()}@startupminds.test`;
    const password = `QA-${randomUUID()}-A1`;
    const { data, error } = await supabase.auth.admin.createUser({
      email, password, email_confirm: true,
      user_metadata: { full_name: "Browser QA", role: workspace.role },
    });
    if (error || !data.user) throw new Error(error?.message ?? "Could not create a test identity");

    try {
      if (workspace.role !== "founder" && workspace.role !== "investor") {
        const result = await supabase.from("users").update({ role: workspace.role }).eq("id", data.user.id);
        if (result.error) throw new Error(result.error.message);
      }

      await page.goto("/login");
      await page.getByLabel("Email", { exact: true }).fill(email);
      await page.getByLabel("Password", { exact: true }).fill(password);
      await page.getByRole("button", { name: "Sign In", exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`/dashboard/${workspace.route}$`));
      await expect(page.getByRole("heading", { name: workspace.heading, exact: true })).toBeVisible();

      if (workspace.role === "founder") {
        await page.goto("/dashboard/super-admin/users");
        await expect(page).toHaveURL(/\/dashboard\/founder$/);
        await page.getByRole("main").locator('a[href="/dashboard/founder/startup"]').first().click();
        await expect(page).toHaveURL(/\/dashboard\/founder\/startup$/);
        await expect(page.getByLabel("Startup Name")).toBeVisible();
      }

      if (workspace.role === "investor") {
        await page.goto("/dashboard/investor/discover");
        await expect(page).toHaveURL(/\/dashboard\/investor\/kyc$/);
        await page.getByPlaceholder("e.g. Sequoia Capital").fill("Synthetic QA Capital");
        await page.getByRole("button", { name: "Save & Continue" }).click();
        await expect(page.getByRole("button", { name: "Choose file" })).toBeVisible();
        await page.locator('input[type="file"]').setInputFiles({
          name: "verification-fixture.pdf",
          mimeType: "application/pdf",
          buffer: Buffer.from("%PDF-1.4\n%%EOF\n"),
        });
        await expect(page.getByText("KYC Status: Under Review")).toBeVisible();
      }
    } finally {
      await supabase.auth.admin.deleteUser(data.user.id);
    }
  });
}
