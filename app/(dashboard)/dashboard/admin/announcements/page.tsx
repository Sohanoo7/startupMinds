export const dynamic = "force-dynamic";

import { requireWorkspace } from "@/lib/supabase/workspace";
import { AdminAnnouncementsPage } from "@/components/dashboard/admin/announcements-page";

export default async function AdminAnnouncements() {
  const { supabase } = await requireWorkspace("admin");


  // Recent announcements (last 20)
  const { data: recent } = await supabase
    .from("notifications")
    .select("id, title, body, created_at, metadata")
    .eq("type", "admin_announcement")
    .order("created_at", { ascending: false })
    .limit(20);

  return <AdminAnnouncementsPage recentAnnouncements={recent ?? []} />;
}
