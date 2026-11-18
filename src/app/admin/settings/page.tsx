import { setLanguage } from "@/lib/actions/language";
import { Globe, KeyRound } from "lucide-react";
import ChangePasswordForm from "@/components/ChangePasswordForm";
import TwoFactorSettings from "@/components/TwoFactorSettings";
import { prisma } from "@/lib/prisma";
import { getFreshSession } from "@/lib/current-user";
import { getT } from "@/lib/i18n";

export default async function AdminSettingsPage() {
  const session = await getFreshSession();
  const lang = session?.language === "EN" ? "EN" : "TR";
  const t = getT(lang);

  const twoFactor = session
    ? await prisma.user.findUnique({
        where: { id: session.userId },
        select: { totpEnabled: true, totpEnabledAt: true },
      })
    : null;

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

      {/* İki adımlı doğrulama — yöneticiler için girişte zorunlu */}
      {twoFactor && (
        <TwoFactorSettings
          enabled={twoFactor.totpEnabled}
          enabledAt={twoFactor.totpEnabledAt?.toISOString() ?? null}
          mandatory
          lang={lang}
        />
      )}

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
              hint: t.pwHint,
            }}
          />
        </div>
      </div>
    </div>
  );
}
