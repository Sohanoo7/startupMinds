import { requireWorkspace } from "@/lib/supabase/workspace";
import { AdminSettingsPage } from "@/components/dashboard/admin/settings-page";

export const dynamic = "force-dynamic";

export default async function SuperAdminSettings() {
  const { supabase } = await requireWorkspace("super-admin");


  const { data: settings } = await supabase.from("platform_settings").select("*").order("key");

  return <AdminSettingsPage settings={settings ?? []} />;
}
