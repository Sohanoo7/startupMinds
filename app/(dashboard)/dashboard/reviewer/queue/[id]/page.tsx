export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";
import { requireWorkspace } from "@/lib/supabase/workspace";
import ReviewQueueDetail from "@/components/dashboard/reviewer/review-queue-detail";

export default async function ReviewQueueDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase, user } = await requireWorkspace("reviewer");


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
      versions:pitch_versions(id, version, created_at)
    `)
    .eq("id", id)
    .single();

  if (!pitch) notFound();

  const { data: existingReview } = await supabase
    .from("pitch_reviews")
    .select("*")
    .eq("pitch_id", id)
    .eq("reviewer_id", user.id)
    .single();

  return (
    <ReviewQueueDetail
      pitch={pitch}
      reviewerId={user.id}
      existingReview={existingReview}
    />
  );
}
