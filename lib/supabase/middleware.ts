import { createServerClient, type SetAllCookies } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { hasSupabaseConfig } from "./config";
import { getDashboardPath } from "@/lib/utils";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });
  const pathname = request.nextUrl.pathname;
  const isDashboard = pathname === "/dashboard" || pathname.startsWith("/dashboard/");
  const isAuthPage = ["/login", "/register", "/forgot-password"].includes(pathname);
  const isAccountApi = pathname.startsWith("/api/") && ![
    "/api/health", "/api/auth/callback", "/api/cron/event-reminders",
  ].includes(pathname);

  if (!hasSupabaseConfig()) {
    if (isDashboard) return NextResponse.redirect(new URL("/login", request.url));
    if (pathname.startsWith("/api/") && pathname !== "/api/health" && !pathname.startsWith("/api/cron/")) {
      return NextResponse.json({ error: "Backend is not configured" }, { status: 503 });
    }
    return supabaseResponse;
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: Parameters<SetAllCookies>[0]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  function redirectTo(path: string) {
    const response = NextResponse.redirect(new URL(path, request.url));
    for (const cookie of supabaseResponse.cookies.getAll()) response.cookies.set(cookie);
    return response;
  }

  if (user && (isDashboard || isAuthPage || isAccountApi)) {
    const { data: profile } = await supabase
      .from("users")
      .select("role, is_active")
      .eq("id", user.id)
      .maybeSingle();

    if (!profile?.is_active) {
      await supabase.auth.signOut({ scope: "local" });
      if (isDashboard) return redirectTo("/login?error=inactive");
      if (isAccountApi) {
        const response = NextResponse.json({ error: "Account unavailable" }, { status: 403 });
        for (const cookie of supabaseResponse.cookies.getAll()) response.cookies.set(cookie);
        return response;
      }
      return supabaseResponse;
    }

    const home = getDashboardPath(profile.role);
    const ownDashboard = pathname === home || pathname.startsWith(`${home}/`) ||
      (profile.role === "super_admin" && (pathname === "/dashboard/admin" || pathname.startsWith("/dashboard/admin/")));
    if (isAuthPage || (isDashboard && !ownDashboard)) return redirectTo(home);
  }

  if (!user && isDashboard) return redirectTo("/login");

  return supabaseResponse;
}
