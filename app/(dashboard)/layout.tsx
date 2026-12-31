import { DashboardShell } from "@/components/dashboard/shell";
import { requireWorkspace } from "@/lib/supabase/workspace";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = await requireWorkspace();
  return <DashboardShell user={user}>{children}</DashboardShell>;
}
