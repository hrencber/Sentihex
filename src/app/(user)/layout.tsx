import { redirect } from "next/navigation";
import { getFreshSession } from "@/lib/current-user";
import AppShell from "@/components/AppShell";

export default async function UserLayout({ children }: { children: React.ReactNode }) {
  const session = await getFreshSession();

  if (!session) {
    redirect("/login");
  }

  return <AppShell session={session}>{children}</AppShell>;
}
