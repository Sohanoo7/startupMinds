import { createAdminClient, createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { sendConnectionRequestEmail, sendConnectionAcceptedEmail } from "@/lib/email/resend";
import { z } from "zod";

const connectionInput = z.object({ receiver_id: z.uuid(), message: z.string().trim().max(1000).nullish() });
const connectionDecision = z.object({ request_id: z.uuid(), action: z.enum(["accept", "reject", "block"]) });

async function notifyConnection(senderId: string, receiverId: string, accepted: boolean, message?: string | null) {
  if (!process.env.RESEND_API_KEY || !process.env.SUPABASE_SERVICE_ROLE_KEY) return;
  try {
    const { data } = await createAdminClient().from("users")
      .select("id, full_name, email").in("id", [senderId, receiverId]).eq("is_active", true);
    const sender = data?.find(({ id }) => id === senderId);
    const receiver = data?.find(({ id }) => id === receiverId);
    if (!sender || !receiver) return;
    const delivery = accepted
      ? await sendConnectionAcceptedEmail(sender.email, sender.full_name, receiver.full_name)
      : await sendConnectionRequestEmail(receiver.email, receiver.full_name, sender.full_name,
        message || "I'd like to connect with you on StartupMinds.");
    if (delivery?.error) console.warn(JSON.stringify({ event: "connection_email_failed" }));
  } catch {
    console.warn(JSON.stringify({ event: "connection_email_failed" }));
  }
}

// POST /api/connections — send a connection request
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const input = connectionInput.safeParse(await req.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "A valid recipient and optional message are required" }, { status: 400 });
  const { receiver_id, message } = input.data;
  if (receiver_id === user.id) return NextResponse.json({ error: "Cannot connect to yourself" }, { status: 400 });

  // Check for existing request
  const { data: existing } = await supabase
    .from("connection_requests")
    .select("id, status")
    .eq("sender_id", user.id)
    .eq("receiver_id", receiver_id)
    .single();

  if (existing) {
    return NextResponse.json({ error: "Connection request already exists", status: existing.status }, { status: 409 });
  }

  const { data: request, error } = await supabase
    .from("connection_requests")
    .insert({ sender_id: user.id, receiver_id, message: message ?? null, status: "pending" })
    .select()
    .single();

  if (error?.code === "23505") return NextResponse.json({ error: "Connection request already exists" }, { status: 409 });
  if (error) return NextResponse.json({ error: "Could not send the connection request" }, { status: 500 });

  // Audit log
  await supabase.from("audit_logs").insert({
    actor_id: user.id,
    action: "connection_requested",
    entity_type: "connection_request",
    entity_id: request.id,
    new_data: { receiver_id, status: "pending" },
  });
  await notifyConnection(user.id, receiver_id, false, message);

  return NextResponse.json({ success: true, request });
}

// PATCH /api/connections — accept or reject a request
export async function PATCH(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const input = connectionDecision.safeParse(await req.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "A valid request ID and decision are required" }, { status: 400 });
  const { request_id, action } = input.data;

  // Verify the current user is the receiver
  const { data: connReq } = await supabase
    .from("connection_requests")
    .select("id, status, sender_id")
    .eq("id", request_id)
    .eq("receiver_id", user.id)
    .single();

  if (!connReq) return NextResponse.json({ error: "Request not found" }, { status: 404 });
  if (connReq.status !== "pending") return NextResponse.json({ error: "The request has already been resolved" }, { status: 409 });

  const statusMap: Record<string, string> = { accept: "accepted", reject: "rejected", block: "blocked" };
  const newStatus = statusMap[action];

  const { data: updated, error } = await supabase
    .from("connection_requests")
    .update({ status: newStatus, updated_at: new Date().toISOString() })
    .eq("id", request_id)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();

  if (error) return NextResponse.json({ error: "Could not update the connection request" }, { status: 500 });
  if (!updated) return NextResponse.json({ error: "The request has already been resolved" }, { status: 409 });

  // Audit log
  await supabase.from("audit_logs").insert({
    actor_id: user.id,
    action: `connection_${action}ed`,
    entity_type: "connection_request",
    entity_id: request_id,
    new_data: { status: newStatus },
  });
  if (action === "accept") await notifyConnection(connReq.sender_id, user.id, true);

  return NextResponse.json({ success: true, status: newStatus });
}

// GET /api/connections — list my connections and pending requests
export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const filter = url.searchParams.get("filter") ?? "all"; // all | pending | accepted

  let query = supabase
    .from("connection_requests")
    .select(`
      *,
      sender:users!sender_id(id, full_name, avatar_url, role),
      receiver:users!receiver_id(id, full_name, avatar_url, role)
    `)
    .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
    .order("created_at", { ascending: false });

  if (filter === "pending") query = query.eq("status", "pending");
  if (filter === "accepted") query = query.eq("status", "accepted");

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ connections: data ?? [] });
}
