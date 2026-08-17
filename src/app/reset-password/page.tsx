import { Suspense } from "react";
import { cookies } from "next/headers";
import ResetPasswordForm from "./ResetPasswordForm";
import { getT } from "@/lib/i18n";

export default async function ResetPasswordPage() {
  const cookieStore = await cookies();
  const lang = (cookieStore.get("lang")?.value ?? "TR") as "TR" | "EN";
  const t = getT(lang);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 px-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-lg">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-slate-900">Sentihex</h1>
          <p className="mt-1 text-sm text-slate-500">{t.resetPwSubtitle}</p>
        </div>
        <Suspense fallback={<div className="text-center text-sm text-slate-500 py-8">{t.loading}</div>}>
          <ResetPasswordForm />
        </Suspense>
      </div>
    </div>
  );
}
