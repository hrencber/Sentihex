import { prisma } from "@/lib/prisma";
import { getFreshSession } from "@/lib/current-user";
import { getT } from "@/lib/i18n";

export const dynamic = "force-dynamic";

// İşlem koduna göre renk
const ACTION_STYLES: Record<string, string> = {
  "user.create": "bg-green-100 text-green-700",
  "user.delete": "bg-red-100 text-red-700",
  "user.bulk_delete": "bg-red-100 text-red-700",
  "user.bulk_reset": "bg-amber-100 text-amber-700",
  "user.bulk_move": "bg-blue-100 text-blue-700",
  "company.create": "bg-green-100 text-green-700",
  "company.update": "bg-blue-100 text-blue-700",
  "company.delete": "bg-red-100 text-red-700",
  "deadline.update": "bg-violet-100 text-violet-700",
  "auth.login": "bg-slate-100 text-slate-600",
};

export default async function AdminAuditPage() {
  const session = await getFreshSession();
  const lang = session?.language === "EN" ? "EN" : "TR";
  const t = getT(lang);
  const locale = lang === "EN" ? "en-US" : "tr-TR";

  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">{t.adminAuditTitle}</h1>
        <p className="text-slate-500 mt-1">{t.adminAuditSub}</p>
      </div>

      {logs.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white py-12 text-center text-slate-500 shadow-sm">
          {t.adminAuditEmpty}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[720px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                {t.adminAuditCols.map((h) => (
                  <th key={h} className="px-5 py-3 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50">
                  <td className="px-5 py-3 text-sm text-slate-500 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString(locale, {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        ACTION_STYLES[log.action] ?? "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {log.action}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-sm text-slate-700">
                    {log.actorName ? (
                      <span>
                        {log.actorName}
                        <span className="text-slate-400"> · {log.actorEmail}</span>
                      </span>
                    ) : (
                      log.actorEmail
                    )}
                  </td>
                  <td className="px-5 py-3 text-sm text-slate-500">{log.detail ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
