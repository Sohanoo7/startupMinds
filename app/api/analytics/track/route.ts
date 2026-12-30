import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new Response(null, { status: 204 });

  const body = await request.json().catch(() => null);
  const id = z.string().uuid().safeParse(body?.entity_id);
  if (!id.success || body?.event_name !== "startup_view") {
    return Response.json({ error: "Invalid analytics event" }, { status: 400 });
  }

  const { error } = await supabase.rpc("record_startup_view", { p_startup_id: id.data });
  if (error) return Response.json({ error: "Could not record view" }, { status: 500 });
  return new Response(null, { status: 204 });
}
