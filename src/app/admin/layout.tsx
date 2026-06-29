import { redirect } from "next/navigation";
import { getFreshSession } from "@/lib/current-user";
import AdminShell from "@/components/AdminShell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getFreshSession();

  if (!session || session.role !== "ADMIN") {
    redirect("/login");
  }

  return <AdminShell session={session}>{children}</AdminShell>;
}
