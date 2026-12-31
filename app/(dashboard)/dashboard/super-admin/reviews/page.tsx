import { requireWorkspace } from "@/lib/supabase/workspace";
import { SuperAdminReviewsPage } from "@/components/dashboard/super-admin/reviews-page";

export const dynamic = "force-dynamic";

export default async function SuperAdminReviews() {
  const { supabase } = await requireWorkspace("super-admin");


  const { data: reviews } = await supabase
    .from("pitch_reviews")
    .select(`*, users!reviewer_id(full_name), pitches(startups(name, logo_url))`)
    .order("created_at", { ascending: false });

  return <SuperAdminReviewsPage reviews={reviews ?? []} />;
}
