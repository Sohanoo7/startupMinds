export const dynamic = "force-dynamic";

import { requireWorkspace } from "@/lib/supabase/workspace";
import AdminUsersPage from "@/components/dashboard/admin/users-page";

export default async function UsersPage() {
  const { supabase, user } = await requireWorkspace("admin");

  const profile = user;

  const { data: users } = await supabase.rpc("admin_user_directory");

  return <AdminUsersPage users={users ?? []} currentUserId={user.id} isSuperAdmin={profile.role === "super_admin"} />;
}
