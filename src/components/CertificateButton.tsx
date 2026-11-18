"use client";

import { useRouter } from "next/navigation";
import { Award } from "lucide-react";

export default function CertificateButton({ label, href = "/certificate" }: { label: string; href?: string }) {
  const router = useRouter();

  return (
    <button
      onClick={() => router.push(href)}
      className="inline-flex items-center gap-2 rounded-full border border-purple-500 bg-gradient-to-r from-blue-50 to-purple-50 px-6 py-2.5 text-sm font-medium text-purple-700 transition-all hover:from-blue-100 hover:to-purple-100 hover:shadow-md"
    >
      <Award className="h-4 w-4" />
      {label}
    </button>
  );
}
