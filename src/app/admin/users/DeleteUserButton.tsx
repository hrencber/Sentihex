"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { getT } from "@/lib/i18n";
import ConfirmationDialog from "@/components/ui/confirmation-dialog";

export default function DeleteUserButton({
  userId,
  userName,
  lang = "TR",
}: {
  userId: string;
  userName: string;
  lang?: "TR" | "EN";
}) {
  const t = getT(lang);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleConfirm() {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, { method: "DELETE" });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        toast.error(body?.error || t.deleteError);
        return;
      }
      toast.success(t.deleteSuccess);
      router.refresh();
    } catch {
      toast.error(t.deleteError);
    } finally {
      setLoading(false);
      setOpen(false);
    }
  }

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
        aria-label={t.actionDelete}
        title={t.actionDelete}
        className="text-slate-500 hover:text-red-600 hover:bg-red-50"
      >
        <Trash2 className="w-3 h-3" />
      </Button>
      <ConfirmationDialog
        open={open}
        onOpenChange={setOpen}
        title={t.actionDelete}
        description={t.deleteConfirm(userName)}
        confirmLabel={t.actionDelete}
        destructive
        onConfirm={handleConfirm}
        loading={loading}
      />
    </>
  );
}
