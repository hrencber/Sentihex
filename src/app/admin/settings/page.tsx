import { getDeadline, deadlineFormatted, deadlineToInputValue, daysLeftFrom } from "@/lib/config";
import { setDeadline } from "@/lib/actions/admin";
import { setLanguage } from "@/lib/actions/language";
import { Calendar, Clock, CheckCircle2, KeyRound, Globe } from "lucide-react";
import ChangePasswordForm from "@/components/ChangePasswordForm";
import { getFreshSession } from "@/lib/current-user";
import { getT } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const [session, deadline] = await Promise.all([
    getFreshSession(),
    getDeadline(),
  ]);
  const daysLeft = daysLeftFrom(deadline);
  const lang = session?.language === "EN" ? "EN" : "TR";
  const t = getT(lang);

  const inputValue = deadlineToInputValue(deadline);
  const formatted = deadlineFormatted(deadline, lang === "EN" ? "en" : "tr");

  const statusColor =
    daysLeft <= 7
      ? "text-red-600 bg-red-50 border-red-200"
      : daysLeft <= 14
      ? "text-amber-600 bg-amber-50 border-amber-200"
      : "text-green-600 bg-green-50 border-green-200";

  return (
    <div className="p-8 max-w-2xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">{t.adminSettingsTitle}</h1>
        <p className="text-slate-500 mt-1">{t.adminSettingsSub}</p>
      </div>

      {/* Dil seçimi */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden mb-6">
        <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100">
            <Globe className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">{t.adminLangTitle}</p>
            <p className="text-xs text-slate-500">{t.adminLangSub}</p>
          </div>
        </div>
        <div className="px-6 py-5">
          <div className="flex gap-3 max-w-sm">
            <form action={setLanguage.bind(null, "TR")} className="flex-1">
              <button
                type="submit"
                className={`flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors ${
                  lang === "TR"
                    ? "border-blue-600 bg-blue-50 text-blue-700"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Globe className="h-4 w-4" />
                Türkçe
              </button>
            </form>
            <form action={setLanguage.bind(null, "EN")} className="flex-1">
              <button
                type="submit"
                className={`flex w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors ${
                  lang === "EN"
                    ? "border-blue-600 bg-blue-50 text-blue-700"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Globe className="h-4 w-4" />
                English
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Deadline card */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden mb-6">
        <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100">
            <Calendar className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">{t.adminDeadlineTitle}</p>
            <p className="text-xs text-slate-500">{t.adminDeadlineSub}</p>
          </div>
        </div>

        <div className="px-6 py-5">
          <div className="mb-5 flex items-center gap-4">
            <div className="flex-1">
              <p className="text-xs font-medium text-slate-400 mb-1">{t.adminCurrentDeadline}</p>
              <p className="text-lg font-semibold text-slate-900">{formatted}</p>
            </div>
            <div className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium ${statusColor}`}>
              <Clock className="h-4 w-4 flex-shrink-0" />
              {t.adminDeadlineStatus(daysLeft)}
            </div>
          </div>

          <form action={setDeadline}>
            <div className="mb-4">
              <label htmlFor="deadline" className="block text-sm font-medium text-slate-700 mb-2">
                {t.adminNewDeadline}
              </label>
              <input
                id="deadline"
                name="deadline"
                type="date"
                defaultValue={inputValue}
                min={new Date().toISOString().slice(0, 10)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-500/20 transition-colors"
              />
            </div>
            <button
              type="submit"
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700"
            >
              <CheckCircle2 className="h-4 w-4" />
              {t.adminSaveDate}
            </button>
          </form>
        </div>
      </div>

      {/* Şifre değiştirme */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100">
            <KeyRound className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">{t.adminPwTitle}</p>
            <p className="text-xs text-slate-500">{t.adminPwSub}</p>
          </div>
        </div>
        <div className="px-6 py-5 max-w-sm">
          <ChangePasswordForm
            lang={lang}
            labels={{
              current: t.pwCurrent,
              next: t.pwNew,
              confirm: t.pwConfirm,
              submit: t.pwSubmit,
              success: t.pwSuccess,
            }}
          />
        </div>
      </div>
    </div>
  );
}
