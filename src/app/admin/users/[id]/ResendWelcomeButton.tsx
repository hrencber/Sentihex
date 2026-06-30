"use client";

import { useState, useTransition } from "react";
import { Mail, Loader2, Check } from "lucide-react";
import { toast } from "sonner";
import { resendWelcomeEmail } from "../actions";
import ConfirmationDialog from "@/components/ui/confirmation-dialog";

const L = {
  TR: {
    label: "Hoş geldin mailini gönder",
    title: "Hoş Geldin Mailini Gönder",
    confirm:
      "Bu kullanıcıya YENİ bir geçici şifre oluşturulup hoş geldin maili gönderilecek. (Eski şifresi geçersiz olur.) Devam?",
    sent: "Gönderildi",
    sentToast: "Hoş geldin maili gönderildi.",
    send: "Gönder",
    cancel: "İptal",
  },
  EN: {
    label: "Send welcome email",
    title: "Send Welcome Email",
    confirm:
      "A NEW temporary password will be generated and a welcome email sent to this user. (The old password becomes invalid.) Continue?",
    sent: "Sent",
    sentToast: "Welcome email sent.",
    send: "Send",
    cancel: "Cancel",
  },
} as const;

export default function ResendWelcomeButton({
  userId,
  lang = "TR",
}: {
  userId: string;
  lang?: "TR" | "EN";
}) {
  const t = L[lang];
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);

  function handleConfirm() {
    start(async () => {
      const res = await resendWelcomeEmail(userId);
      if (res?.error) {
        toast.error(res.error);
      } else {
        toast.success(t.sentToast);
        setDone(true);
        setTimeout(() => setDone(false), 4000);
      }
      setOpen(false);
    });
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        disabled={pending || done}
        aria-busy={pending}
        aria-disabled={pending || done}
        className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
      >
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : done ? (
          <Check className="h-4 w-4 text-green-600" />
        ) : (
          <Mail className="h-4 w-4" />
        )}
        {done ? t.sent : t.label}
      </button>
      <ConfirmationDialog
        open={open}
        onOpenChange={setOpen}
        title={t.title}
        description={t.confirm}
        confirmLabel={t.send}
        cancelLabel={t.cancel}
        onConfirm={handleConfirm}
        loading={pending}
      />
    </>
  );
}
