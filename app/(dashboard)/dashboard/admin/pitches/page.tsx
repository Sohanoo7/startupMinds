export const dynamic = "force-dynamic";

import { requireWorkspace } from "@/lib/supabase/workspace";
import AdminPitchesList from "@/components/dashboard/admin/pitches-list";

export default async function AdminPitchesPage() {
  const { supabase } = await requireWorkspace("admin");


  const { data: pitches } = await supabase
    .from("pitches")
    .select(`
      *,
      startup:startups(id, name, logo_url, stage, industry),
      reviews:pitch_reviews(id, overall_score, recommendation, reviewer:users!pitch_reviews_reviewer_id_fkey(full_name))
    `)
    .order("submitted_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  return <AdminPitchesList pitches={pitches ?? []} />;
}
