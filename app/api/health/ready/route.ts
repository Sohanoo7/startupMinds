import { observe } from "@/lib/api/observability";

export const GET = observe("/api/health/ready", async () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  let ready = false;
  if (url && key) {
    try {
      const response = await fetch(new URL("/rest/v1/rpc/workspace_ready", url), {
        method: "POST",
        cache: "no-store",
        headers: { apikey: key, "Content-Type": "application/json" },
        body: "{}",
        signal: AbortSignal.timeout(3500),
      });
      ready = response.ok && await response.json() === true;
    } catch {
      // A timeout or unavailable backend leaves the service unready.
    }
  }
  return Response.json({ status: ready ? "ready" : "unavailable" }, {
    status: ready ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
});
