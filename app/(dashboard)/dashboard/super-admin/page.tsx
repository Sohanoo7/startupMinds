import { requireWorkspace } from "@/lib/supabase/workspace";
import { SuperAdminOverview } from "@/components/dashboard/admin/super-admin-overview";

export default async function SuperAdminDashboardPage() {
  const { supabase } = await requireWorkspace("super-admin");


  const [
    { count: totalUsers },
    { count: totalStartups },
    { count: totalInvestors },
    { count: publishedPitches },
    { count: pendingKYC },
    { data: recentAuditLogs },
  ] = await Promise.all([
    supabase.from("users").select("id", { count: "exact", head: true }),
    supabase.from("startups").select("*", { count: "exact", head: true }),
    supabase.from("investors").select("*", { count: "exact", head: true }),
    supabase.from("pitches").select("*", { count: "exact", head: true }).eq("status", "published"),
    supabase.from("kyc_documents").select("*", { count: "exact", head: true }).eq("status", "pending"),
    supabase
      .from("audit_logs")
      .select("*, users(full_name)")
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  return (
    <SuperAdminOverview
      stats={{
        totalUsers: totalUsers ?? 0,
        totalStartups: totalStartups ?? 0,
        totalInvestors: totalInvestors ?? 0,
        publishedPitches: publishedPitches ?? 0,
        pendingKYC: pendingKYC ?? 0,
      }}
      recentAuditLogs={recentAuditLogs ?? []}
    />
  );
}
