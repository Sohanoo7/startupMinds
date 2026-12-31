import { requireWorkspace } from "@/lib/supabase/workspace";
import { AdminInvestorsPage } from "@/components/dashboard/admin/investors-page";

export const dynamic = "force-dynamic";

export default async function AdminInvestors() {
  const { supabase } = await requireWorkspace("admin");


  const { data: investors } = await supabase
    .from("investors")
    .select(`
      *, users(full_name, avatar_url, is_active, created_at, location),
      kyc_documents(id, status)
    `)
    .order("created_at", { ascending: false });

  return <AdminInvestorsPage investors={investors ?? []} />;
}
