export const dynamic = "force-dynamic";

import { requireWorkspace } from "@/lib/supabase/workspace";
import SettingsPage from "@/components/dashboard/settings-page";

export default async function InvestorSettingsPage() {
  const { supabase, user } = await requireWorkspace("investor");

  const { data: profile } = await supabase.rpc("get_my_profile");

  const { data: notifPrefs } = await supabase
    .from("notification_preferences")
    .select("*")
    .eq("user_id", user.id)
    .single();

  return <SettingsPage profile={profile} notifPrefs={notifPrefs} />;
}
