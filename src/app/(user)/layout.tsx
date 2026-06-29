import { redirect } from "next/navigation";
import { getFreshSession } from "@/lib/current-user";
import AppShell from "@/components/AppShell";

export default async function UserLayout({ children }: { children: React.ReactNode }) {
  const layoutStart = performance.now();
  console.log("[PERF] UserLayout START");

  const sessionStart = performance.now();
  const session = await getFreshSession();
  const sessionDuration = performance.now() - sessionStart;
  console.log(`[PERF] UserLayout getFreshSession duration: ${sessionDuration.toFixed(2)}ms`);

  if (!session) {
    console.log("[PERF] UserLayout redirecting to /login (no session)");
    redirect("/login");
  }

  const shellStart = performance.now();
  const result = <AppShell session={session}>{children}</AppShell>;
  const shellDuration = performance.now() - shellStart;
  console.log(`[PERF] UserLayout AppShell render duration: ${shellDuration.toFixed(2)}ms`);

  const totalDuration = performance.now() - layoutStart;
  console.log(`[PERF] UserLayout END: ${totalDuration.toFixed(2)}ms`);

  return result;
}
