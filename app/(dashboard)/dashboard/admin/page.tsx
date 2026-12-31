import { requireWorkspace } from "@/lib/supabase/workspace";
import { AdminOverview } from "@/components/dashboard/admin/overview";

export default async function AdminDashboardPage() {
  const { supabase } = await requireWorkspace("admin");


  const [
    { count: totalUsers },
    { count: totalStartups },
    { count: pendingPitches },
    { count: pendingKYC },
    { count: pendingReports },
  ] = await Promise.all([
    supabase.from("users").select("id", { count: "exact", head: true }),
    supabase.from("startups").select("*", { count: "exact", head: true }),
    supabase.from("pitches").select("*", { count: "exact", head: true }).eq("status", "submitted"),
    supabase.from("kyc_documents").select("*", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("reports").select("*", { count: "exact", head: true }).eq("status", "pending"),
  ]);

  const { data: recentPitches } = await supabase
    .from("pitches")
    .select("id, status, created_at, startups(name)")
    .in("status", ["submitted", "under_review"])
    .order("created_at", { ascending: false })
    .limit(10);

  return (
    <AdminOverview
      stats={{
        totalUsers: totalUsers ?? 0,
        totalStartups: totalStartups ?? 0,
        pendingPitches: pendingPitches ?? 0,
        pendingKYC: pendingKYC ?? 0,
        pendingReports: pendingReports ?? 0,
      }}
      recentPitches={recentPitches ?? []}
    />
  );
}
