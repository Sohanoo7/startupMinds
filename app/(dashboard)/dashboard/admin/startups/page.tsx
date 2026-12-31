export const dynamic = "force-dynamic";

import { requireWorkspace } from "@/lib/supabase/workspace";
import AdminStartupsList from "@/components/dashboard/admin/startups-list";

export default async function AdminStartupsPage() {
  const { supabase } = await requireWorkspace("admin");


  const { data: startups } = await supabase
    .from("startups")
    .select(`
      id, name, tagline, stage, industry, is_verified, is_featured, created_at,
      founder:users!startups_founder_id_fkey(full_name),
      pitches(id, status),
      health_scores:startup_health_scores(overall_score)
    `)
    .order("created_at", { ascending: false });

  return <AdminStartupsList startups={startups ?? []} />;
}
