import { requireWorkspace } from "@/lib/supabase/workspace";
import { AdminEventsPage } from "@/components/dashboard/admin/events-page";

export const dynamic = "force-dynamic";

export default async function SuperAdminEvents() {
  const { supabase, user } = await requireWorkspace("super-admin");


  const { data: events } = await supabase
    .from("events")
    .select(`*, event_registrations(id, registration_type)`)
    .order("created_at", { ascending: false });

  return <AdminEventsPage events={events ?? []} adminId={user.id} />;
}
