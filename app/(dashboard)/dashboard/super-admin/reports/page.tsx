import { requireWorkspace } from "@/lib/supabase/workspace";
import { AdminReportsPage } from "@/components/dashboard/admin/reports-page";

export const dynamic = "force-dynamic";

export default async function SuperAdminReports() {
  const { supabase, user } = await requireWorkspace("super-admin");


  const { data: reports } = await supabase
    .from("reports")
    .select(`*, users!reporter_id(full_name)`)
    .order("created_at", { ascending: false });

  return <AdminReportsPage reports={reports ?? []} adminId={user.id} />;
}
