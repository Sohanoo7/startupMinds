export const dynamic = "force-dynamic";

import { requireWorkspace } from "@/lib/supabase/workspace";
import ReviewQueue from "@/components/dashboard/reviewer/review-queue";

export default async function ReviewQueuePage() {
  const { supabase } = await requireWorkspace("reviewer");

  const { data: pitches } = await supabase
    .from("pitches")
    .select(`
      id, status, created_at, submitted_at, tagline:company_overview,
      startup:startups(id, name, stage, industry, logo_url)
    `)
    .in("status", ["submitted", "assigned", "under_review", "resubmitted"])
    .order("submitted_at", { ascending: true, nullsFirst: false });

  return <ReviewQueue pitches={pitches ?? []} />;
}
