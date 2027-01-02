import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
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

async function signIn(page: Page, email: string, password: string) {
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
}

async function verificationLink(email: string, subject: RegExp) {
  const mailServer = "http://127.0.0.1:54324";
  let messageId: string | undefined;
  await expect.poll(async () => {
    const response = await fetch(`${mailServer}/api/v1/messages`);
    if (!response.ok) return false;
    const inbox = await response.json() as {
      messages: { ID: string; Subject: string; To: { Address: string }[] }[];
    };
    messageId = inbox.messages.find((message) => subject.test(message.Subject) &&
      message.To.some(({ Address }) => Address === email))?.ID;
    return Boolean(messageId);
  }, { timeout: 12_000 }).toBe(true);

  const response = await fetch(`${mailServer}/api/v1/message/${messageId}`);
  if (!response.ok) throw new Error("Could not read the local test email");
  const message = await response.json() as { HTML: string };
  const href = Array.from(message.HTML.matchAll(/href="([^"]+)"/gi), ([, link]) => link)
    .find((link) => link.includes("/auth/v1/verify?"));
  if (!href) throw new Error("The local email did not contain a verification link");
  const url = new URL(href.replaceAll("&amp;", "&"));
  if (!["localhost", "127.0.0.1"].includes(url.hostname)) throw new Error("Expected a local authentication link");
  return url.toString();
}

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
      await signIn(page, email, password);
      await expect(page).toHaveURL(new RegExp(`/dashboard/${workspace.route}$`));
      await expect(page.getByRole("heading", { name: workspace.heading, exact: true })).toBeVisible();

      if (workspace.role === "founder") {
        const readiness = await page.request.get("/api/health/ready");
        expect(readiness.status()).toBe(200);
        expect(await readiness.json()).toEqual({ status: "ready" });
        const invalid = await page.request.post("/api/pitch/restore", {
          headers: { "Content-Type": "application/json" }, data: "{",
        });
        expect(invalid.status()).toBe(400);
        expect(invalid.headers()["x-request-id"]).toBeTruthy();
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

test("signup confirmation and password reset work through real auth emails", async ({ page }) => {
  const supabase = createClient(localSupabase!, serviceKey!, { auth: { persistSession: false } });
  const email = `email-qa-${randomUUID()}@startupminds.test`;
  const password = `QA-${randomUUID()}-A1`;
  const newPassword = `QA-${randomUUID()}-B2`;
  try {
    await page.goto("/register?role=founder");
    await page.getByLabel("Full Name").fill("Email Workflow QA");
    await page.getByLabel("Email Address").fill(email);
    await page.getByLabel("Password", { exact: true }).fill(password);
    await page.getByRole("button", { name: "Create Free Account" }).click();
    await expect(page.getByRole("status")).toContainText("Check your email");
    await signIn(page, email, password);
    await expect(page.locator("form").getByRole("alert")).toContainText("Confirm your email");
    await page.goto(await verificationLink(email, /confirm/i));
    await expect(page).toHaveURL(/\/dashboard\/founder$/);
    await page.getByRole("button", { name: "Account menu" }).click();
    await page.getByRole("menuitem", { name: "Sign Out" }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.getByRole("link", { name: "Forgot password?" }).click();
    await expect(page.getByRole("heading", { name: "Reset password", exact: true })).toBeVisible();
    await page.getByLabel("Email", { exact: true }).fill(email);
    const recoveryResponse = page.waitForResponse((response) =>
      response.request().method() === "POST" && new URL(response.url()).pathname === "/auth/v1/recover"
    );
    await page.getByRole("button", { name: "Send Reset Link" }).click();
    const recovery = await recoveryResponse;
    if (!recovery.ok()) {
      const details = await recovery.json() as { error_code?: string };
      throw new Error(`Local password recovery returned ${recovery.status()} (${details.error_code ?? "unknown error"})`);
    }
    await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
    await page.goto(await verificationLink(email, /reset/i));
    await expect(page.getByRole("heading", { name: "Set a new password" })).toBeVisible();
    await page.getByLabel("New password", { exact: true }).fill(newPassword);
    await page.getByLabel("Confirm new password", { exact: true }).fill(newPassword);
    await page.getByRole("button", { name: "Update password" }).click();
    await expect(page.getByRole("heading", { name: "Password updated" })).toBeVisible();
    await page.getByRole("link", { name: "Sign in", exact: true }).click();
    await signIn(page, email, password);
    await expect(page.locator("form").getByRole("alert")).toContainText("Invalid login credentials");
    await signIn(page, email, newPassword);
    await expect(page).toHaveURL(/\/dashboard\/founder$/);
  } finally {
    const { data: user } = await supabase.from("users").select("id").eq("email", email).maybeSingle();
    if (user) await supabase.auth.admin.deleteUser(user.id);
  }
});
