"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Trash2, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

export default function DeleteUserButton({
  userId,
  userName,
  lang = "TR",
}: {
  userId: string;
  userName: string;
  lang?: "TR" | "EN";
}) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleDelete() {
    const msg =
      lang === "EN"
        ? `Are you sure you want to delete ${userName}?`
        : `${userName} kullanıcısını silmek istediğinize emin misiniz?`;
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
    >
      {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
    </Button>
  );
}
