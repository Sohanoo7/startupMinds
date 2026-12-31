import { requireWorkspace } from "@/lib/supabase/workspace";
import { ReviewerMyReviewsPage } from "@/components/dashboard/reviewer/my-reviews-page";

export const dynamic = "force-dynamic";

export default async function ReviewerReviews() {
  const { supabase, user } = await requireWorkspace("reviewer");

  const { data: reviews } = await supabase
    .from("pitch_reviews")
    .select(`
      *,
      pitches(
        id, status, ai_quality_score, amount_raising,
        startups(id, name, logo_url, industry, stage)
      )
    `)
    .eq("reviewer_id", user.id)
    .order("created_at", { ascending: false });

  return <ReviewerMyReviewsPage reviews={reviews ?? []} />;
}
