"use client";

import { useState, useActionState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import DepartmentSelect from "@/components/DepartmentSelect";
import { Pencil, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { editUser } from "@/app/admin/users/actions";

const LABELS = {
  TR: {
    trigger: "Düzenle",
    title: "Kullanıcıyı Düzenle",
    name: "Ad Soyad",
    email: "E-posta",
    department: "Departman",
    position: "Pozisyon",
    company: "Şirket",
    companyPlaceholder: "Şirket seçin…",
    language: "Dil",
    langTR: "Türkçe",
    langEN: "İngilizce",
    role: "Rol",
    roleUser: "Kullanıcı",
    roleAdmin: "Yönetici",
    roleFounder: "Kurucu",
    active: "Aktif",
    activeYes: "Aktif",
    activeNo: "Pasif",
    submit: "Kaydet",
    cancel: "İptal",
    saved: "Kullanıcı güncellendi.",
  },
  EN: {
    trigger: "Edit",
    title: "Edit User",
    name: "Full Name",
    email: "Email",
    department: "Department",
    position: "Position",
    company: "Company",
    companyPlaceholder: "Select a company…",
    language: "Language",
    langTR: "Turkish",
    langEN: "English",
    role: "Role",
    roleUser: "User",
    roleAdmin: "Admin",
    roleFounder: "Founder",
    active: "Status",
    activeYes: "Active",
    activeNo: "Inactive",
    submit: "Save",
    cancel: "Cancel",
    saved: "User updated.",
  },
};

type CompanyOption = { id: string; name: string };

type UserData = {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string | null;
  position: string | null;
  language: string;
  companyId: string | null;
  isActive: boolean;
};

export default function EditUserDialog({
  user,
  lang = "TR",
  companies,
  isFounder = false,
  compact = false,
}: {
  user: UserData;
  lang?: "TR" | "EN";
  companies: CompanyOption[];
  isFounder?: boolean;
  compact?: boolean;
}) {
  const L = LABELS[lang];
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(
    editUser.bind(null, user.id),
    undefined
  );

  // Başarıda toast + kapat; [state] obje kimliğine bağlı (useActionState success
  // true'da kaldığı için boolean'a bağlamak tekrarlı düzenlemeyi bozar, render
  // sırasında setOpen çağırmak diyaloğun yeniden açılmasını engeller).
  useEffect(() => {
    if (state?.success) {
      toast.success(L.saved);
      // Bilinçli: diyalog, sunucu aksiyonunun sonucuna göre kapanır (yukarıdaki açıklama)
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOpen(false);
    }
  }, [state, L]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className={compact ? "inline-flex items-center justify-center rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-blue-600" : "inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-700"} aria-label={compact ? L.trigger : undefined} title={compact ? L.trigger : undefined}>
        <Pencil className="h-3.5 w-3.5" />
        {compact ? null : L.trigger}
      </DialogTrigger>
      <DialogContent className="bg-white border-slate-200 text-slate-900 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{L.title}</DialogTitle>
        </DialogHeader>
        <form action={action} className="space-y-4 mt-2">
          <div className="space-y-2">
            <Label className="text-slate-700">{L.name}</Label>
            <Input
              name="name"
              defaultValue={user.name}
              className="bg-white border-slate-300 text-slate-900"
              required
            />
          </div>
          <div className="space-y-2">
            <Label className="text-slate-700">{L.email}</Label>
            <Input
              name="email"
              type="email"
              defaultValue={user.email}
              className="bg-white border-slate-300 text-slate-900"
              required
            />
          </div>
          <div className="space-y-2">
            <Label className="text-slate-700">{L.company}</Label>
            <select
              name="companyId"
              defaultValue={user.companyId || ""}
              className="w-full h-9 rounded-md bg-white border border-slate-300 text-slate-900 text-sm px-3"
            >
              <option value="">{L.companyPlaceholder}</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label className="text-slate-700">{L.department}</Label>
            <DepartmentSelect lang={lang} current={user.department} />
          </div>
          <div className="space-y-2">
            <Label className="text-slate-700">{L.position}</Label>
            <Input
              name="position"
              defaultValue={user.position || ""}
              className="bg-white border-slate-300 text-slate-900"
            />
          </div>
          <div className="space-y-2">
            <Label className="text-slate-700">{L.language}</Label>
            <select
              name="language"
              defaultValue={user.language}
              className="w-full h-9 rounded-md bg-white border border-slate-300 text-slate-900 text-sm px-3"
            >
              <option value="TR">{L.langTR}</option>
              <option value="EN">{L.langEN}</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label className="text-slate-700">{L.active}</Label>
            <select
              name="isActive"
              defaultValue={String(user.isActive)}
              className="w-full h-9 rounded-md bg-white border border-slate-300 text-slate-900 text-sm px-3"
            >
              <option value="true">{L.activeYes}</option>
              <option value="false">{L.activeNo}</option>
            </select>
          </div>
          {isFounder && (
            <div className="space-y-2">
              <Label className="text-slate-700">{L.role}</Label>
              <select
                name="role"
                defaultValue={user.role}
                className="w-full h-9 rounded-md bg-white border border-slate-300 text-slate-900 text-sm px-3"
              >
                <option value="USER">{L.roleUser}</option>
                <option value="ADMIN">{L.roleAdmin}</option>
                <option value="FOUNDER">{L.roleFounder}</option>
              </select>
            </div>
          )}
          {state?.error && <p className="text-red-600 text-sm">{state.error}</p>}
          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              className="border-slate-300 text-slate-700"
            >
              {L.cancel}
            </Button>
            <Button
              type="submit"
              disabled={pending}
              aria-busy={pending}
              aria-disabled={pending}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {pending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
              {L.submit}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
