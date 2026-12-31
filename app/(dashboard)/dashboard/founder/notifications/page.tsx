export const dynamic = "force-dynamic";

import { requireWorkspace } from "@/lib/supabase/workspace";
import NotificationsPage from "@/components/dashboard/notifications-page";

export default async function FounderNotificationsPage() {
  const { supabase, user } = await requireWorkspace("founder");

  const { data: notifications } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  return <NotificationsPage notifications={notifications ?? []} userId={user.id} role="founder" />;
}
