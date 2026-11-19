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
import { UserPlus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { addUser } from "./actions";

const LABELS = {
  TR: {
    trigger: "Kullanıcı Ekle",
    title: "Yeni Kullanıcı Ekle",
    name: "Ad Soyad",
    email: "E-posta",
    department: "Departman",
    company: "Şirket",
    companyPlaceholder: "Şirket seçin…",
    role: "Rol",
    roleUser: "Kullanıcı",
    roleAdmin: "Yönetici",
    quizLang: "Quiz Dili",
    langTR: "Türkçe",
    langEN: "İngilizce",
    passwordNote: "Kullanıcı, hoş geldin e-postasındaki bağlantıyla kendi şifresini belirler. Admin şifre girmez.",
    submit: "Ekle",
    added: "Kullanıcı eklendi.",
  },
  EN: {
    trigger: "Add User",
    title: "Add New User",
    name: "Full Name",
    email: "Email",
    department: "Department",
    company: "Company",
    companyPlaceholder: "Select a company…",
    role: "Role",
    roleUser: "User",
    roleAdmin: "Admin",
    quizLang: "Quiz Language",
    langTR: "Turkish",
    langEN: "English",
    passwordNote: "The user sets their own password via a link in the welcome email. The admin does not enter a password.",
    submit: "Add",
    added: "User added.",
  },
} as const;

type CompanyOption = { id: string; name: string };

export default function AddUserDialog({
  lang = "TR",
  companies,
  founder = false,
}: {
  lang?: "TR" | "EN";
  companies: CompanyOption[];
  founder?: boolean;
}) {
  const L = LABELS[lang];
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(addUser, undefined);

  // Başarılı eklemede toast göster + diyaloğu kapat. Bağımlılık [state] (obje
  // kimliği) çünkü useActionState success değeri true'da kalıyor; boolean'a
  // bağlanırsak effect ilk başarıdan sonra bir daha tetiklenmez (tekrarlı ekleme
  // bozulur) ve render sırasında setOpen çağırmak diyaloğun yeniden açılmasını engeller.
  useEffect(() => {
    if (state?.success) {
      toast.success(L.added);
      // Bilinçli: diyalog, sunucu aksiyonunun sonucuna göre kapanır (yukarıdaki açıklama)
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setOpen(false);
    }
  }, [state, L]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition-colors">
        <UserPlus className="w-4 h-4" />
        {L.trigger}
      </DialogTrigger>
      <DialogContent className="bg-white border-slate-200 text-slate-900">
        <DialogHeader>
          <DialogTitle>{L.title}</DialogTitle>
        </DialogHeader>
        <form action={action} className="space-y-4 mt-2">
          <div className="space-y-2">
            <Label className="text-slate-700">{L.name}</Label>
            <Input name="name" placeholder="Ali Yılmaz" className="bg-white border-slate-300 text-slate-900" required />
          </div>
          <div className="space-y-2">
            <Label className="text-slate-700">{L.email}</Label>
            <Input name="email" type="email" placeholder="ali@sirket.com" className="bg-white border-slate-300 text-slate-900" required />
          </div>
          <div className="space-y-2">
            <Label className="text-slate-700">{L.company}</Label>
            <select
              name="companyId"
              defaultValue=""
              required
              className="w-full h-9 rounded-md bg-white border border-slate-300 text-slate-900 text-sm px-3"
            >
              <option value="" disabled>{L.companyPlaceholder}</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label className="text-slate-700">{L.department}</Label>
            <DepartmentSelect lang={lang} />
          </div>
          {founder && (
            <div className="space-y-2">
              <Label className="text-slate-700">{L.role}</Label>
              <select
                name="role"
                defaultValue="USER"
                className="w-full h-9 rounded-md bg-white border border-slate-300 text-slate-900 text-sm px-3"
              >
                <option value="USER">{L.roleUser}</option>
                <option value="ADMIN">{L.roleAdmin}</option>
              </select>
            </div>
          )}
          <div className="space-y-2">
            <Label className="text-slate-700">{L.quizLang}</Label>
            <select
              name="language"
              defaultValue="TR"
              className="w-full h-9 rounded-md bg-white border border-slate-300 text-slate-900 text-sm px-3"
            >
              <option value="TR">{L.langTR}</option>
              <option value="EN">{L.langEN}</option>
            </select>
          </div>
          <p className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-500">
            {L.passwordNote}
          </p>
          {state?.error && <p className="text-red-600 text-sm">{state.error}</p>}
          <Button type="submit" disabled={pending} aria-busy={pending} aria-disabled={pending} className="w-full bg-blue-600 hover:bg-blue-700">
            {pending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            {L.submit}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
