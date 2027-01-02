import type { createClient } from "@/lib/supabase/server";

type Operation = "pitch_analysis" | "pitch_restore" | "health_score" | "matchmaking";

export async function checkRequestBudget(supabase: Awaited<ReturnType<typeof createClient>>, operation: Operation) {
  const { data: retryAfter, error } = await supabase.rpc("consume_request_budget", { p_operation: operation });
  if (error?.code === "42501") return Response.json({ error: "Account unavailable" }, { status: 403 });
  if (error || typeof retryAfter !== "number") {
    return Response.json({ error: "Request service temporarily unavailable" }, { status: 503 });
  }
  if (retryAfter > 0) {
    return Response.json({ error: "Too many requests. Try again shortly." }, {
      status: 429,
      headers: { "Retry-After": String(retryAfter) },
    });
  }
  return null;
}
