import { requireAdmin } from "@/lib/auth/authorization";
import AdminShell from "@/components/AdminShell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();

  return <AdminShell session={session}>{children}</AdminShell>;
}
