import { requireWorkspace } from "@/lib/supabase/workspace";
import { SuperAdminRolesPage } from "@/components/dashboard/super-admin/roles-page";

export const dynamic = "force-dynamic";

export default async function SuperAdminRoles() {
  const { supabase } = await requireWorkspace("super-admin");


  const [{ data: customRoles }, { data: admins }] = await Promise.all([
    supabase.from("custom_roles").select("*, users!created_by(full_name)").order("created_at", { ascending: false }),
    supabase.rpc("admin_user_directory"),
  ]);

  return <SuperAdminRolesPage customRoles={customRoles ?? []} admins={admins ?? []} />;
}
