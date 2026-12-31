import { requireWorkspace } from "@/lib/supabase/workspace";
import AdminPitchesList from "@/components/dashboard/admin/pitches-list";

export const dynamic = "force-dynamic";

export default async function SuperAdminPitches() {
  const { supabase } = await requireWorkspace("super-admin");


  const { data: pitches } = await supabase
    .from("pitches")
    .select(`*, startups(name, logo_url, industry, stage, users!founder_id(full_name))`)
    .order("created_at", { ascending: false });

  return <AdminPitchesList pitches={pitches ?? []} />;
}
