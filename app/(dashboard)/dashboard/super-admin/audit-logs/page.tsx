import { requireWorkspace } from "@/lib/supabase/workspace";
import { SuperAdminAuditLogsPage } from "@/components/dashboard/super-admin/audit-logs-page";

export const dynamic = "force-dynamic";

export default async function SuperAdminAuditLogs() {
  const { supabase } = await requireWorkspace("super-admin");


  const { data: logs } = await supabase
    .from("audit_logs")
    .select(`*, users!actor_id(full_name)`)
    .order("created_at", { ascending: false })
    .limit(100);

  return <SuperAdminAuditLogsPage logs={logs ?? []} />;
}
