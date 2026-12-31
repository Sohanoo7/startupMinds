export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";
import { requireWorkspace } from "@/lib/supabase/workspace";
import AdminPitchDetail from "@/components/dashboard/admin/pitch-detail";

export default async function AdminPitchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase, user } = await requireWorkspace("admin");


  const { data: pitch } = await supabase
    .from("pitches")
    .select(`
      *,
      startup:startups(
        *,
        founder:users!startups_founder_id_fkey(id, full_name, avatar_url)
      ),
      reviews:pitch_reviews(
        *,
        reviewer:users!pitch_reviews_reviewer_id_fkey(id, full_name, avatar_url)
      ),
      versions:pitch_versions(id, version, created_at, change_summary)
    `)
    .eq("id", id)
    .single();

  if (!pitch) notFound();

  return <AdminPitchDetail pitch={pitch} adminId={user.id} />;
}
