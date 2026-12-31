import { redirect } from "next/navigation";

import { requireWorkspace } from "@/lib/supabase/workspace";
import { getDashboardPath } from "@/lib/utils";

export default async function DashboardEntry() {
  const { user } = await requireWorkspace();
  redirect(getDashboardPath(user.role));
}
