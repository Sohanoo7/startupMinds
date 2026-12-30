export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import FounderAnalytics from "@/components/dashboard/founder/analytics";

export default async function FounderAnalyticsPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: startup } = await supabase
    .from("startups")
    .select("id, name")
    .eq("founder_id", user.id)
    .single();

  if (!startup) redirect("/dashboard/founder");

  const [
    { data: healthHistory },
    { data: activity },
    { data: connections },
  ] = await Promise.all([
    supabase
      .from("startup_health_scores")
      .select("overall_score, traction_score, growth_score, engagement_score, team_quality_score, business_model_score, computed_at")
      .eq("startup_id", startup.id)
      .order("computed_at", { ascending: true })
      .limit(12),
    supabase.rpc("get_founder_activity", { p_startup_id: startup.id }),
    supabase
      .from("connection_requests")
      .select("status, created_at")
      .eq("receiver_id", user.id)
      .order("created_at", { ascending: false }),
  ]);

  return (
    <FounderAnalytics
      startupName={startup.name}
      healthHistory={healthHistory ?? []}
      pitchViews={activity?.views ?? []}
      connections={connections ?? []}
      crmStages={activity?.stages ?? []}
    />
  );
}
