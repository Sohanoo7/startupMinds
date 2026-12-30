import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const conversationInput = z.object({ other_user_id: z.string().uuid() });

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const input = conversationInput.safeParse(await request.json().catch(() => null));
  if (!input.success || input.data.other_user_id === user.id) {
    return Response.json({ error: "Choose another user to message" }, { status: 400 });
  }

  const { data, error } = await supabase.rpc("start_conversation", {
    other_user: input.data.other_user_id,
  });
  if (error?.code === "42501") return Response.json({ error: error.message }, { status: 403 });
  if (error) return Response.json({ error: "Could not open the conversation" }, { status: 500 });
  return Response.json({ conversation_id: data });
}
