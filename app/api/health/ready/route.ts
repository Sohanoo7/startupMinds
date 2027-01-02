import { observe } from "@/lib/api/observability";
import { createClient } from "@supabase/supabase-js";

export const GET = observe("/api/health/ready", async () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  let ready = false;
  if (url && key) {
    try {
      const supabase = createClient(url, key, {
        auth: { autoRefreshToken: false, persistSession: false },
        global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
      });
      const { data, error } = await supabase.rpc("workspace_ready").abortSignal(AbortSignal.timeout(3500));
      ready = !error && data === true;
    } catch {
      // A timeout or unavailable backend leaves the service unready.
    }
  }
  return Response.json({ status: ready ? "ready" : "unavailable" }, {
    status: ready ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
});
