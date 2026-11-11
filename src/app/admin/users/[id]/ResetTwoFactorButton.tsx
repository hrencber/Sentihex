"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Smartphone, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { resetUserTwoFactor } from "@/lib/actions/two-factor";
import ConfirmationDialog from "@/components/ui/confirmation-dialog";

const L = {
  TR: {
    label: "2FA'yı sıfırla",
    title: "İki Adımlı Doğrulamayı Sıfırla",
    confirm:
      "Kullanıcının authenticator kaydı silinecek. Bir sonraki girişinde yeni bir QR kodu okutarak yeniden kurması gerekecek. (Telefonunu kaybeden ya da değiştiren kullanıcılar için.) Devam?",
    doneToast: "2FA sıfırlandı. Kullanıcı bir sonraki girişte yeniden kuracak.",
    reset: "Sıfırla",
    cancel: "İptal",
  },
  EN: {
    label: "Reset 2FA",
    title: "Reset Two-Step Verification",
    confirm:
      "The user's authenticator enrollment will be removed. They will have to scan a new QR code on their next sign-in. (For users who lost or replaced their phone.) Continue?",
    doneToast: "2FA reset. The user will set it up again on next sign-in.",
    reset: "Reset",
    cancel: "Cancel",
  },
} as const;

export default function ResetTwoFactorButton({
  userId,
  lang = "TR",
}: {
  userId: string;
  lang?: "TR" | "EN";
}) {
  const t = L[lang];
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();

  function handleConfirm() {
    start(async () => {
      const res = await resetUserTwoFactor(userId);
      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.success(t.doneToast);
        router.refresh(); // "2FA" satırı ve buton güncel duruma geçsin
      }
      setOpen(false);
    });
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        disabled={pending}
        aria-busy={pending}
        className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Smartphone className="h-4 w-4" />}
        {t.label}
      </button>
      <ConfirmationDialog
        open={open}
        onOpenChange={setOpen}
        title={t.title}
        description={t.confirm}
        confirmLabel={t.reset}
        cancelLabel={t.cancel}
        onConfirm={handleConfirm}
        loading={pending}
      />
    </>
  );
}
