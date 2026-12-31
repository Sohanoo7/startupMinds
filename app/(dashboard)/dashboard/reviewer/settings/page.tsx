import { requireWorkspace } from "@/lib/supabase/workspace";
import SettingsPage from "@/components/dashboard/settings-page";

export const dynamic = "force-dynamic";

export default async function ReviewerSettings() {
  const { supabase, user } = await requireWorkspace("reviewer");

  const { data: profile } = await supabase.rpc("get_my_profile");
  const { data: preferences } = await supabase.from("notification_preferences").select("*").eq("user_id", user.id).single();

  return <SettingsPage profile={profile} notifPrefs={preferences} />;
}
