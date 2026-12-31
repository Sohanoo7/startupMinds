import { requireWorkspace } from "@/lib/supabase/workspace";
import { LeaderboardPage } from "@/components/dashboard/leaderboard-page";

export const dynamic = "force-dynamic";

export default async function InvestorLeaderboard() {
  const { supabase } = await requireWorkspace("investor");

  const { data: startups } = await supabase
    .rpc("rank_startups", { p_type: "health_score", p_limit: 50 });

  return <LeaderboardPage initialStartups={startups ?? []} />;
}
