"use client";

import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";

export default function ExportButton() {
  async function handleExport() {
    const res = await fetch("/api/admin/export-report");
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `phishing-awareness-rapor-${new Date().toISOString().split("T")[0]}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Button onClick={handleExport} variant="outline" className="border-slate-300 text-slate-700 hover:bg-slate-100">
      <Download className="w-4 h-4 mr-2" />
      Excel Raporu İndir
    </Button>
  );
}
