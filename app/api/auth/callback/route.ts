import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getDashboardPath } from "@/lib/utils";
import { hasSupabaseConfig } from "@/lib/supabase/config";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const isRecovery = type === "recovery";
  const failurePath = isRecovery ? "/forgot-password?error=link" : "/login?error=link";

  if (!code && !tokenHash) return NextResponse.redirect(new URL(failurePath, request.url));
  if (!hasSupabaseConfig()) return NextResponse.redirect(new URL("/login?error=unavailable", request.url));
  const supabase = await createClient();

  const result = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash && (type === "email" || type === "recovery")
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type })
      : null;

  if (!result || result.error || !result.data.user) {
    return NextResponse.redirect(new URL(failurePath, request.url));
  }

  const { data: profile, error } = await supabase
    .from("users")
    .select("role, is_active")
    .eq("id", result.data.user.id)
    .maybeSingle();

  if (error) return NextResponse.redirect(new URL("/login?error=unavailable", request.url));
  if (!profile?.is_active) {
    await supabase.auth.signOut({ scope: "local" });
    return NextResponse.redirect(new URL("/login?error=inactive", request.url));
  }

  const path = isRecovery ? "/reset-password" : getDashboardPath(profile.role);
  return NextResponse.redirect(new URL(path, request.url));
}
