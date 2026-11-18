"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import ConfirmationDialog from "@/components/ui/confirmation-dialog";
import { deleteTraining } from "@/lib/actions/trainings";

export default function DeleteTrainingButton({
  trainingId,
  ui,
  redirectTo,
}: {
  trainingId: string;
  ui: "TR" | "EN";
  redirectTo: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  const t =
    ui === "EN"
      ? {
          label: "Delete training",
          title: "Delete Training",
          desc: "The training, its videos and all employee progress will be permanently deleted. Continue?",
          confirm: "Delete",
          cancel: "Cancel",
          done: "Training deleted.",
        }
      : {
          label: "Eğitimi sil",
          title: "Eğitimi Sil",
          desc: "Eğitim, videoları ve tüm çalışan ilerlemeleri kalıcı olarak silinecek. Devam?",
          confirm: "Sil",
          cancel: "İptal",
          done: "Eğitim silindi.",
        };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        disabled={pending}
        className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-60"
      >
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
        {t.label}
      </button>
      <ConfirmationDialog
        open={open}
        onOpenChange={setOpen}
        title={t.title}
        description={t.desc}
        confirmLabel={t.confirm}
        cancelLabel={t.cancel}
        loading={pending}
        onConfirm={() =>
          start(async () => {
            const res = await deleteTraining(trainingId);
            if (res.error) toast.error(res.error);
            else {
              toast.success(t.done);
              router.push(redirectTo);
            }
            setOpen(false);
          })
        }
      />
    </>
  );
}
