import { requireWorkspace } from "@/lib/supabase/workspace";
import { FounderOverview } from "@/components/dashboard/founder/overview";

export const dynamic = "force-dynamic";

export default async function FounderDashboardPage() {
  const { supabase, user } = await requireWorkspace("founder");

  const [{ data: startup }, { data: connections }] = await Promise.all([
    supabase.from("startups").select("*, startup_health_scores(*)").eq("founder_id", user.id).order("created_at").limit(1).maybeSingle(),
    supabase.from("connection_requests").select("id").or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`).eq("status", "accepted").limit(1),
  ]);

  const [
    { data: pitch },
    { data: stats },
    { data: recentMatches },
  ] = await Promise.all([
    startup ? supabase.from("pitches").select("*").eq("startup_id", startup.id).order("created_at", { ascending: false }).limit(1).maybeSingle() : { data: null },
    startup ? supabase.rpc("get_founder_stats", { p_user_id: user.id }) : { data: null },
    startup ? supabase.from("startup_matches").select("compatibility_score, investors(user_id, organization)").eq("startup_id", startup.id).eq("is_dismissed", false).order("compatibility_score", { ascending: false }).limit(3) : { data: [] },
  ]);

  return (
    <FounderOverview
      startup={startup}
      pitch={pitch}
      stats={stats as Record<string, number> | null}
      profileComplete={Boolean(user.bio && user.location)}
      recentMatches={recentMatches ?? []}
      hasConnections={(connections?.length ?? 0) > 0}
    />
  );
}
