import { requireWorkspace } from "@/lib/supabase/workspace";
import { SuperAdminStartupsPage } from "@/components/dashboard/super-admin/startups-page";

export const dynamic = "force-dynamic";

export default async function SuperAdminStartups() {
  const { supabase } = await requireWorkspace("super-admin");


  const { data: startups } = await supabase
    .from("startups")
    .select(`*, users!founder_id(full_name), startup_health_scores(overall_score), pitches(status)`)
    .order("created_at", { ascending: false });

  return <SuperAdminStartupsPage startups={startups ?? []} />;
}
