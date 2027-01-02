import { observe } from "@/lib/api/observability";
import { checkRequestBudget } from "@/lib/api/request-budget";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import { analyzePitch } from "@/lib/ai/pitch-analysis";

export const maxDuration = 45;

export const POST = observe("/api/pitch/analyze", async (request) => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const input = z.string().uuid().safeParse(body?.pitchId ?? body?.pitch_id);
  if (!input.success) return Response.json({ error: "A valid pitch ID is required" }, { status: 400 });

  const { data: pitch, error } = await supabase
    .from("pitches")
    .select(`id, startup_id, updated_at, ai_quality_score, status, company_overview, problem_statement,
      solution_description, unique_value_proposition, target_market:customer_segments, tam, sam,
      som, revenue_model, monthly_growth_rate, total_customers, mrr, amount_raising,
      milestones_achieved, future_roadmap, startups!inner(founder_id)`)
    .eq("id", input.data)
    .eq("startups.founder_id", user.id)
    .maybeSingle();
  if (error) return Response.json({ error: "Could not read the pitch" }, { status: 500 });
  if (!pitch) return Response.json({ error: "Pitch not found" }, { status: 404 });
  if (pitch.ai_quality_score !== null) {
    return Response.json({ success: true, quality_score: pitch.ai_quality_score });
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return Response.json({ error: "Pitch analysis is unavailable" }, { status: 503 });
  }

  const limited = await checkRequestBudget(supabase, "pitch_analysis");
  if (limited) return limited;

  const { id, startup_id, updated_at, ai_quality_score, status, startups, ...content } = pitch;
  try {
    const analysis = await analyzePitch(content, apiKey);
    const { data: saved, error: saveError } = await createAdminClient()
      .from("pitches")
      .update({ ai_quality_score: analysis.quality_score, ai_analysis: analysis })
      .eq("id", id)
      .eq("updated_at", updated_at)
      .select("id")
      .maybeSingle();
    if (saveError) return Response.json({ error: "Could not save the analysis" }, { status: 500 });
    if (!saved) return Response.json({ error: "The pitch changed while it was being analyzed. Try again." }, { status: 409 });

    await supabase.rpc("compute_startup_health_score", { p_startup_id: startup_id });
    return Response.json({ success: true, quality_score: analysis.quality_score });
  } catch {
    return Response.json({ error: "The analysis provider is unavailable. Try again later." }, { status: 502 });
  }
});
