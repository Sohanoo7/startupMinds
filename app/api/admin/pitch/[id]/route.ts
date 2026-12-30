import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const changeInput = z.object({
  status: z.enum(["under_review", "approved", "changes_requested", "rejected", "published", "archived"]),
  notes: z.string().trim().max(5000).optional(),
});

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const id = z.string().uuid().safeParse((await params).id);
  const change = changeInput.safeParse(await request.json().catch(() => null));
  if (!id.success || !change.success) {
    return Response.json({ error: "A valid pitch and status are required" }, { status: 400 });
  }

  const { error } = await supabase.rpc("moderate_pitch", {
    p_pitch_id: id.data, p_status: change.data.status, p_note: change.data.notes || null,
  });
  if (error?.code === "42501") return Response.json({ error: "Forbidden" }, { status: 403 });
  if (error?.code === "P0002") return Response.json({ error: "Pitch not found" }, { status: 404 });
  if (error?.code === "23514") return Response.json({ error: error.message }, { status: 409 });
  if (error) return Response.json({ error: "Could not update the pitch" }, { status: 500 });
  return Response.json({ success: true });
}
