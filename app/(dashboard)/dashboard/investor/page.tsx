import { requireWorkspace } from "@/lib/supabase/workspace";
import { InvestorOverview } from "@/components/dashboard/investor/overview";

export const dynamic = "force-dynamic";

export default async function InvestorDashboardPage() {
  const { supabase, user } = await requireWorkspace("investor");

  const { data: investor } = await supabase
    .from("investors")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!investor) return <InvestorOverview investor={null} crmRecords={[]} matches={[]} />;

  const [{ data: crmRecords }, { data: matches }] = await Promise.all([
    supabase.from("crm_records").select("*, startups(name, stage, industry, logo_url)")
      .eq("investor_id", investor.id).order("updated_at", { ascending: false }).limit(5),
    supabase.from("startup_matches").select("*, startups(name, stage, industry, logo_url, health_score)")
      .eq("investor_id", investor.id).eq("is_dismissed", false)
      .order("compatibility_score", { ascending: false }).limit(5),
  ]);

  return (
    <InvestorOverview
      investor={investor}
      crmRecords={crmRecords ?? []}
      matches={matches ?? []}
    />
  );
}
