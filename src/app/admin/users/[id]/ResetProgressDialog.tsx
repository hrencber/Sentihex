"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, RotateCcw } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { resetUserProgress, type ProgressResetScope } from "../actions";

const L = {
  TR: {
    trigger: "İlerlemeyi Sıfırla",
    title: "İlerlemeyi Sıfırla",
    intro: (name: string) => `${name} için Phishing Awareness eğitiminde neyi sıfırlamak istiyorsunuz?`,
    options: {
      video: { label: "Yalnızca video", desc: "Video ilerlemesi silinir; videoyu baştan izler. Quiz sonuçları korunur." },
      quiz: { label: "Yalnızca quiz", desc: "Tüm quiz denemeleri silinir; quiz'i yeniden çözer. Geçtiyse sertifikası da kalkar." },
      both: { label: "Video ve quiz", desc: "Eğitim tamamen baştan başlar: video ve tüm quiz denemeleri silinir." },
    },
    warning: "Bu işlem geri alınamaz.",
    confirm: "Sıfırla",
    cancel: "İptal",
    done: "İlerleme sıfırlandı.",
  },
  EN: {
    trigger: "Reset Progress",
    title: "Reset Progress",
    intro: (name: string) => `What do you want to reset in ${name}'s Phishing Awareness training?`,
    options: {
      video: { label: "Video only", desc: "Video progress is cleared; they watch it again. Quiz results are kept." },
      quiz: { label: "Quiz only", desc: "All quiz attempts are cleared; they take the quiz again. Their certificate is removed if they passed." },
      both: { label: "Video and quiz", desc: "The training starts over: video progress and all quiz attempts are cleared." },
    },
    warning: "This cannot be undone.",
    confirm: "Reset",
    cancel: "Cancel",
    done: "Progress reset.",
  },
} as const;

export default function ResetProgressDialog({
  userId,
  userName,
  lang = "TR",
}: {
  userId: string;
  userName: string;
  lang?: "TR" | "EN";
}) {
  const t = L[lang];
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [scope, setScope] = useState<ProgressResetScope>("both");
  const [pending, start] = useTransition();

  function confirm() {
    start(async () => {
      const res = await resetUserProgress(userId, scope);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(t.done);
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50">
        <RotateCcw className="h-4 w-4" />
        {t.trigger}
      </DialogTrigger>
      <DialogContent className="bg-white border-slate-200 text-slate-900">
        <DialogHeader>
          <DialogTitle>{t.title}</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-slate-600">{t.intro(userName)}</p>
        <div className="space-y-2">
          {(["video", "quiz", "both"] as const).map((k) => (
            <label
              key={k}
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-3 has-checked:border-blue-600 has-checked:bg-blue-50"
            >
              <input
                type="radio"
                name="scope"
                value={k}
                checked={scope === k}
                onChange={() => setScope(k)}
                className="mt-1 accent-blue-600"
              />
              <span>
                <span className="block text-sm font-medium text-slate-900">{t.options[k].label}</span>
                <span className="block text-xs text-slate-500">{t.options[k].desc}</span>
              </span>
            </label>
          ))}
        </div>
        <p className="text-xs text-red-600">{t.warning}</p>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setOpen(false)}
            disabled={pending}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={pending}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
          >
            {pending && <Loader2 className="h-4 w-4 animate-spin" />}
            {t.confirm}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
