import { requireAdmin } from "@/lib/auth/authorization";
import AdminShell from "@/components/AdminShell";
import { listDepartments } from "@/lib/departments";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();
  // Departman (eğitim) modülleri yalnızca FOUNDER'a görünür — quiz/simülasyon yönetimiyle aynı yetki
  const departments =
    session.role === "FOUNDER"
      ? (await listDepartments()).map(({ key, nameTr, nameEn }) => ({ key, nameTr, nameEn }))
      : [];

  return (
    <AdminShell session={session} departments={departments}>
      {children}
    </AdminShell>
  );
}
