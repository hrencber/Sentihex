"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Trash2, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { getT } from "@/lib/i18n";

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
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleDelete() {
    const msg = t.deleteConfirm(userName);
    if (!confirm(msg)) return;
    setLoading(true);
    await fetch(`/api/admin/users/${userId}`, { method: "DELETE" });
    router.refresh();
    setLoading(false);
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleDelete}
      disabled={loading}
      className="text-slate-500 hover:text-red-600 hover:bg-red-50"
      aria-label={t.actionDelete}
      title={t.actionDelete}
    >
      {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
    </Button>
  );
}
