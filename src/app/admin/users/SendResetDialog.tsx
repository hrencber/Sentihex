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
import { Loader2, ShieldAlert, KeyRound, Mail } from "lucide-react";
import { toast } from "sonner";
import { adminSendPasswordReset } from "@/lib/actions/reset-password";

const LABELS = {
  TR: {
    trigger: "Şifre Sıfırla",
    title: "Şifre Sıfırlama E-postası Gönder",
    description: (name: string) => `${name} kullanıcısına şifre sıfırlama e-postası göndermek istediğinize emin misiniz?`,
    detail: "E-posta, 15 dakika geçerli tek kullanımlık bir bağlantı içerecektir.",
    confirm: "E-postayı Gönder",
    cancel: "İptal",
    sent: "Şifre sıfırlama e-postası gönderildi.",
    ok: "Tamam",
    error: "Gönderilemedi: ",
  },
  EN: {
    trigger: "Reset Password",
    title: "Send Password Reset Email",
    description: (name: string) => `Are you sure you want to send a password reset email to ${name}?`,
    detail: "The email will contain a single-use reset link that expires in 15 minutes.",
    confirm: "Send Email",
    cancel: "Cancel",
    sent: "Password reset email sent.",
    ok: "OK",
    error: "Failed: ",
  },
};

export default function SendResetDialog({
  userId,
  lang = "TR",
  userName,
  compact = false,
}: {
  userId: string;
  lang?: "TR" | "EN";
  userName: string;
  compact?: boolean;
}) {
  const L = LABELS[lang];
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(
    async () => adminSendPasswordReset(userId),
    undefined
  );

  const success = state?.success;

  useEffect(() => {
    if (success) toast.success(L.sent);
  }, [success, L]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className={compact ? "inline-flex items-center justify-center rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-blue-600" : "inline-flex items-center gap-2 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-amber-600"} aria-label={compact ? L.trigger : undefined} title={compact ? L.trigger : undefined}>
        {compact ? <KeyRound className="h-3.5 w-3.5" /> : <ShieldAlert className="h-3.5 w-3.5" />}
        {compact ? null : L.trigger}
      </DialogTrigger>
      <DialogContent className="bg-white border-slate-200 text-slate-900">
        <DialogHeader>
          <DialogTitle>{L.title}</DialogTitle>
        </DialogHeader>

        {success ? (
          <div className="py-4 text-center">
            <Mail className="mx-auto h-10 w-10 text-green-500" />
            <p className="mt-3 text-sm text-green-700">{L.sent}</p>
            <Button
              onClick={() => setOpen(false)}
              className="mt-4 bg-blue-600 hover:bg-blue-700"
            >
              {L.ok}
            </Button>
          </div>
        ) : (
          <form action={action} className="space-y-4">
            <p className="text-sm font-medium text-slate-800">{L.description(userName)}</p>
            <p className="text-sm text-slate-500">{L.detail}</p>

            {state?.error && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">
                {L.error}{state.error}
              </p>
            )}

            <div className="flex justify-end gap-3">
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
                className="bg-amber-500 hover:bg-amber-600"
              >
                {pending ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
                {L.confirm}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
