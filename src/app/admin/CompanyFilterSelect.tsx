"use client";

import { useRouter } from "next/navigation";
import { Building2 } from "lucide-react";

type CompanyOption = { id: string; name: string };

export default function CompanyFilterSelect({
  companies,
  value,
  allLabel,
  basePath = "/admin",
}: {
  companies: CompanyOption[];
  value: string;
  allLabel: string;
  basePath?: string;
}) {
  const router = useRouter();

  return (
    <div className="relative">
      <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <select
        value={value || "all"}
        onChange={(e) => {
          const v = e.target.value;
          router.push(v === "all" ? basePath : `${basePath}?company=${v}`);
        }}
        className="appearance-none rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-8 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
      >
        <option value="all">{allLabel}</option>
        {companies.map((c) => (
          <option key={c.id} value={c.id}>{c.name}</option>
        ))}
      </select>
    </div>
  );
}
