import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { checkRequestBudget } from "@/lib/api/request-budget";
import { observe } from "@/lib/api/observability";

const scoreInput = z.object({ startup_id: z.uuid() });

export const POST = observe("/api/health-score", async (request) => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const input = scoreInput.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: "A valid startup ID is required" }, { status: 400 });
  const limited = await checkRequestBudget(supabase, "health_score");
  if (limited) return limited;

  const { data: startup, error: lookupError } = await supabase
    .from("startups").select("id").eq("id", input.data.startup_id).eq("founder_id", user.id).maybeSingle();
  if (lookupError) return Response.json({ error: "Could not read the startup" }, { status: 500 });
  if (!startup) return Response.json({ error: "Startup not found" }, { status: 404 });
  const { data: score, error } = await supabase.rpc("compute_startup_health_score", { p_startup_id: startup.id });
  if (error) return Response.json({ error: "Could not calculate the score" }, { status: 500 });
  return Response.json({ score });
});
