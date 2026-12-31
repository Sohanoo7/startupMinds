import { requireWorkspace } from "@/lib/supabase/workspace";
import { SuperAdminUsersPage } from "@/components/dashboard/super-admin/users-page";

export const dynamic = "force-dynamic";

export default async function SuperAdminUsers() {
  const { supabase } = await requireWorkspace("super-admin");


  const { data: users } = await supabase.rpc("admin_user_directory");

  return <SuperAdminUsersPage users={users ?? []} />;
}
