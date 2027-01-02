import { z } from "zod";
import { observe } from "@/lib/api/observability";
import { checkRequestBudget } from "@/lib/api/request-budget";
import { createClient } from "@/lib/supabase/server";

const restoreInput = z.object({ version_id: z.uuid() });

export const POST = observe("/api/pitch/restore", async (request) => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const input = restoreInput.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: "A valid pitch version ID is required" }, { status: 400 });
  const limited = await checkRequestBudget(supabase, "pitch_restore");
  if (limited) return limited;

  const { error } = await supabase.rpc("restore_pitch_version", { p_version_id: input.data.version_id });
  if (error?.code === "P0002") return Response.json({ error: "Version not found" }, { status: 404 });
  if (error?.code === "23514") return Response.json({ error: "Only editable pitches can be restored" }, { status: 409 });
  if (error?.code === "42501") return Response.json({ error: "Access denied" }, { status: 403 });
  if (error) return Response.json({ error: "Could not restore the pitch version" }, { status: 500 });
  return Response.json({ success: true });
});
