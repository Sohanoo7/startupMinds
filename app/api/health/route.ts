import { hasSupabaseConfig } from "@/lib/supabase/config";

export async function GET() {
  const configured = hasSupabaseConfig();
  return Response.json(
    { status: configured ? "ok" : "unconfigured" },
    { status: configured ? 200 : 503, headers: { "Cache-Control": "no-store" } }
  );
}
