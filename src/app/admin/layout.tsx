import { redirect } from "next/navigation";
import { getFreshSession } from "@/lib/current-user";
import AdminShell from "@/components/AdminShell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const layoutStart = performance.now();
  console.log("[PERF] AdminLayout START");

  const sessionStart = performance.now();
  const session = await getFreshSession();
  const sessionDuration = performance.now() - sessionStart;
  console.log(`[PERF] AdminLayout getFreshSession duration: ${sessionDuration.toFixed(2)}ms`);

  if (!session || session.role !== "ADMIN") {
    console.log(`[PERF] AdminLayout redirecting to /login (role check failed)`);
    redirect("/login");
  }

  const shellStart = performance.now();
  const result = <AdminShell session={session}>{children}</AdminShell>;
  const shellDuration = performance.now() - shellStart;
  console.log(`[PERF] AdminLayout AdminShell render duration: ${shellDuration.toFixed(2)}ms`);

  const totalDuration = performance.now() - layoutStart;
  console.log(`[PERF] AdminLayout END: ${totalDuration.toFixed(2)}ms`);

  return result;
}
