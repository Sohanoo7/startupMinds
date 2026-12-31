import { requireWorkspace } from "@/lib/supabase/workspace";
import { StartupProfileForm } from "@/components/startup/profile-form";

export default async function StartupProfilePage() {
  const { supabase, user } = await requireWorkspace("founder");

  const { data: startup } = await supabase
    .from("startups")
    .select("*, startup_members(*)")
    .eq("founder_id", user.id)
    .single();

  return <StartupProfileForm startup={startup} userId={user.id} />;
}
