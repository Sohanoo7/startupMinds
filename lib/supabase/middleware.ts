import { createServerClient, type SetAllCookies } from "@supabase/ssr";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { hasSupabaseConfig } from "./config";

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { pathname, searchParams } = request.nextUrl;
  const isDashboard = pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  const isSignIn = pathname === "/login" || pathname === "/register";
  const checksAccount = pathname.startsWith("/api/");

  function redirectTo(path: string) {
    const redirect = NextResponse.redirect(new URL(path, request.url));
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  }

  if (!hasSupabaseConfig()) {
    if (isDashboard) return redirectTo("/login?error=unavailable");
    if (checksAccount) return NextResponse.json({ error: "Backend is not configured" }, { status: 503 });
    return response;
  }

  const projectHost = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).hostname.split(".")[0];
  const sessionCookie = `sb-${projectHost}-auth-token`;
  const hasSession = request.cookies.getAll().some(({ name }) =>
    name === sessionCookie || name.startsWith(`${sessionCookie}.`)
  );

  if (!hasSession) return isDashboard ? redirectTo("/login") : response;

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(cookies: Parameters<SetAllCookies>[0]) {
          for (const { name, value } of cookies) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookies) response.cookies.set(name, value, options);
          response.headers.set("Cache-Control", "private, no-store");
        },
      },
    }
  );

  // The SDK verifies claims and refreshes expiring sessions. Each workspace
  // separately authorizes access against the current role and account status.
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  if (error && isAuthRetryableFetchError(error)) {
    return checksAccount ? NextResponse.json({ error: "Account service unavailable" }, { status: 503 }) : response;
  }
  if (!userId) return isDashboard ? redirectTo("/login") : response;

  if (isSignIn && !searchParams.has("error")) return redirectTo("/dashboard");

  if (checksAccount) {
    const result = await supabase.from("users").select("is_active").eq("id", userId).maybeSingle();
    if (result.error || !result.data?.is_active) {
      const denied = NextResponse.json(
        { error: result.error ? "Account service unavailable" : "Account unavailable" },
        { status: result.error ? 503 : 403 },
      );
      for (const cookie of response.cookies.getAll()) denied.cookies.set(cookie);
      return denied;
    }
  }

  return response;
}
