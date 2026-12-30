import { Resend } from "resend";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";

const announcementInput = z.object({
  title: z.string().trim().min(1).max(160),
  body: z.string().trim().min(1).max(5000),
  audience: z.enum(["all", "founders", "investors", "reviewers"]).default("all"),
  send_email: z.boolean().default(false),
  cta_url: z.string().url().refine((url) => url.startsWith("https://")).optional().or(z.literal("")),
});

const roles = { all: null, founders: "founder", investors: "investor", reviewers: "reviewer" } as const;

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const input = announcementInput.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: "Enter a title, message and valid audience" }, { status: 400 });

  const { title, body, audience, send_email, cta_url } = input.data;
  const role = roles[audience];
  const { data: notified, error } = await supabase.rpc("post_platform_announcement", {
    p_title: title, p_body: body, p_role: role, p_cta_url: cta_url || null,
  });
  if (error?.code === "42501") return Response.json({ error: "Forbidden" }, { status: 403 });
  if (error) return Response.json({ error: "Could not publish the announcement" }, { status: 500 });

  let emailsSent = 0;
  const key = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  if (send_email && key && from && process.env.SUPABASE_SERVICE_ROLE_KEY) {
    const admin = createAdminClient();
    let recipients = admin.from("users")
      .select("email, notification_preferences!inner(email_notifications)")
      .eq("is_active", true).eq("email_verified", true)
      .eq("notification_preferences.email_notifications", true);
    if (role) recipients = recipients.eq("role", role);
    const { data: users } = await recipients.limit(100);
    if (users?.length) {
      const resend = new Resend(key);
      try {
        const { data } = await resend.batch.send(users.map(({ email }) => ({
          from, to: email, subject: title, text: cta_url ? `${body}\n\n${cta_url}` : body,
        })));
        emailsSent = data?.data.length ?? 0;
      } catch {
        // The in-app announcement has already been delivered.
      }
    }
  }
  return Response.json({ success: true, notified, notifications_created: notified, emails_sent: emailsSent });
}
