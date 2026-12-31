import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { getDashboardPath } from "@/lib/utils";
import type { User } from "@/types";

type Workspace = "founder" | "investor" | "reviewer" | "admin" | "super-admin";

// Each render shares one private profile lookup between its page and layout.
const getWorkspaceSession = cache(async () => {
  if (!hasSupabaseConfig()) redirect("/login?error=unavailable");
  const supabase = await createClient();
  const { data, error, status } = await supabase.rpc("get_my_profile");

  if (status === 401 || error?.code === "42501") redirect("/login");
  if (error) throw new Error("The workspace could not load the account profile.");

  const user = data as User | null;
  if (!user) redirect("/login?error=profile");
  if (!user.is_active) redirect("/login?error=inactive");
  return { supabase, user };
});

export async function requireWorkspace(workspace?: Workspace) {
  const session = await getWorkspaceSession();
  const home = getDashboardPath(session.user.role);
  const canOpenAdmin = session.user.role === "super_admin" && workspace === "admin";

  if (workspace && home !== `/dashboard/${workspace}` && !canOpenAdmin) redirect(home);
  return session;
}
