import { requireWorkspace } from "@/lib/supabase/workspace";
import { KYCPage } from "@/components/investor/kyc-page";

export default async function InvestorKYCPage() {
  const { supabase, user } = await requireWorkspace("investor");

  const { data: investor } = await supabase
    .from("investors")
    .select("*, kyc_documents(*)")
    .eq("user_id", user.id)
    .single();

  return <KYCPage investor={investor} userId={user.id} />;
}
