import { prisma } from "@/lib/prisma";
import { ShieldAlert, AlertTriangle, CheckCircle2 } from "lucide-react";

export const dynamic = "force-dynamic";

const T = {
  TR: {
    // fake login
    formTitle: "Oturum Açın",
    formSub: "Devam etmek için kurumsal hesabınızla giriş yapın",
    email: "E-posta",
    username: "Kullanıcı Adı",
    password: "Şifre",
    signIn: "Giriş Yap",
    forgot: "Şifremi Unuttum",
    unlock: "Hesap Kilidini Kaldır",
    rights: "Tüm Hakları Saklıdır.",
    browsers:
      "En İyi, Chrome 11+, Firefox 3+, Opera 9.6.3+ ve Internet Explorer 9 ile 1024x768px çözünürlükte görüntülenir.",
    // awareness
    caught: "Bu bir phishing testiydi 🎣",
    caughtSub: "Endişelenmeyin — bu güvenli bir farkındalık testiydi. Hiçbir bilginiz kaydedilmedi.",
    whatHappened: "Ne oldu?",
    whatHappenedBody: "Size gönderilen e-postadaki bağlantıya tıklayıp sahte bir giriş formuna ulaştınız. Gerçek bir saldırıda bu noktada bilgileriniz çalınmış olurdu.",
    tipsTitle: "Bir dahaki sefere nelere dikkat edin:",
    tips: [
      "Gönderen adresini ve bağlantı URL'lerini dikkatle kontrol edin.",
      "Aciliyet ve tehdit içeren mesajlara şüpheyle yaklaşın.",
      "Şifrenizi yalnızca kendiniz açtığınız, doğruladığınız sitelere girin.",
      "Emin değilseniz bağlantıya tıklamayın; IT'ye bildirin.",
    ],
    cta: "Eğitime Git",
    notFound: "Sayfa bulunamadı.",
  },
  EN: {
    formTitle: "Sign In",
    formSub: "Sign in with your corporate account to continue",
    email: "Email",
    username: "Username",
    password: "Password",
    signIn: "Sign In",
    forgot: "Forgot Password",
    unlock: "Unlock Account",
    rights: "All Rights Reserved.",
    browsers:
      "Best viewed at 1024x768px with Chrome 11+, Firefox 3+, Opera 9.6.3+ and Internet Explorer 9.",
    caught: "This was a phishing test 🎣",
    caughtSub: "Don't worry — this was a safe awareness test. None of your information was stored.",
    whatHappened: "What happened?",
    whatHappenedBody: "You clicked the link in the email and reached a fake login form. In a real attack, your information would have been stolen at this point.",
    tipsTitle: "What to watch for next time:",
    tips: [
      "Carefully check the sender address and link URLs.",
      "Be suspicious of messages that create urgency or threats.",
      "Only enter your password on sites you opened and verified yourself.",
      "If unsure, don't click — report it to IT.",
    ],
    cta: "Go to Training",
    notFound: "Page not found.",
  },
} as const;

export default async function SimLandingPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ done?: string }>;
}) {
  const { token } = await params;
  const { done } = await searchParams;

  const target = await prisma.simulationTarget.findUnique({
    where: { token },
    select: {
      id: true,
      openedAt: true,
      clickedAt: true,
      user: { select: { language: true } },
      campaign: { select: { company: { select: { name: true, primaryColor: true } } } },
    },
  });

  if (!target) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <p className="text-slate-500">{T.TR.notFound}</p>
      </main>
    );
  }

  // Landing açıldıysa tıklama olarak işaretle. Tıklama, mailin açıldığını da
  // kanıtlar — piksel engellenmiş olsa bile openedAt'i geri-doldur (mantıksal
  // tutarlılık: Opened ≥ Clicked).
  if (!done && (!target.clickedAt || !target.openedAt)) {
    const now = new Date();
    await prisma.simulationTarget.update({
      where: { id: target.id },
      data: {
        clickedAt: target.clickedAt ?? now,
        openedAt: target.openedAt ?? now,
      },
    });
  }

  const lang = target.user.language === "EN" ? "EN" : "TR";
  const t = T[lang];
  const color = target.campaign.company.primaryColor || "#2563eb";

  // ── Farkındalık sayfası (form gönderildikten sonra) ──
  if (done) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100">
            <ShieldAlert className="h-8 w-8 text-amber-600" />
          </div>
          <h1 className="text-center text-2xl font-bold text-slate-900">{t.caught}</h1>
          <p className="mt-2 text-center text-sm text-slate-500">{t.caughtSub}</p>

          <div className="mt-6 rounded-xl bg-slate-50 border border-slate-200 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-slate-800">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              {t.whatHappened}
            </p>
            <p className="mt-1 text-sm text-slate-600">{t.whatHappenedBody}</p>
          </div>

          <div className="mt-4">
            <p className="text-sm font-semibold text-slate-800">{t.tipsTitle}</p>
            <ul className="mt-2 space-y-1.5">
              {t.tips.map((tip, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-slate-600">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-green-600" />
                  {tip}
                </li>
              ))}
            </ul>
          </div>

          <a
            href="/login"
            className="mt-6 block w-full rounded-xl px-4 py-3 text-center text-sm font-medium text-white transition-opacity hover:opacity-90"
            style={{ backgroundColor: color }}
          >
            {t.cta}
          </a>
        </div>
      </main>
    );
  }

  // ── Sahte giriş formu (kurumsal portal görünümü) ──
  const companyName = target.campaign.company.name;
  const year = new Date().getFullYear();

  // Dekoratif kabarcıklar — konum/boyut sabit (SSR'de deterministik).
  const bubbles = [
    { s: 140, t: "6%", l: "82%" },
    { s: 90, t: "20%", l: "70%" },
    { s: 60, t: "38%", l: "88%" },
    { s: 110, t: "58%", l: "78%" },
    { s: 70, t: "76%", l: "90%" },
    { s: 100, t: "84%", l: "66%" },
    { s: 50, t: "12%", l: "60%" },
    { s: 44, t: "50%", l: "64%" },
    { s: 120, t: "30%", l: "6%" },
    { s: 64, t: "70%", l: "10%" },
    { s: 40, t: "14%", l: "18%" },
    { s: 80, t: "88%", l: "22%" },
  ];

  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-[#fdf6ef]">
      {/* Dekoratif kabarcıklar */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        {bubbles.map((b, i) => (
          <span
            key={i}
            className="absolute rounded-full"
            style={{
              width: b.s,
              height: b.s,
              top: b.t,
              left: b.l,
              backgroundColor: color,
              opacity: 0.14,
            }}
          />
        ))}
      </div>

      <div className="relative flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-md rounded-[28px] bg-white px-8 py-12 shadow-xl shadow-sky-900/10">
          {/* Logo — nokta kümesi + PCM */}
          <div className="mb-9 flex items-center justify-center gap-3">
            <svg width="58" height="50" viewBox="0 0 60 52" fill="none" aria-hidden>
              {[
                [14, 10, 5], [23, 7, 4], [31, 9, 6], [39, 8, 4], [46, 13, 5],
                [10, 19, 4], [18, 17, 6], [27, 16, 5], [35, 17, 6], [43, 19, 5], [50, 22, 4],
                [12, 27, 5], [21, 26, 6], [29, 26, 5], [37, 27, 6], [45, 28, 5],
                [16, 35, 5], [25, 35, 6], [33, 35, 5], [41, 35, 5],
                [21, 43, 4], [29, 43, 5], [37, 42, 4],
              ].map(([cx, cy, r], i) => (
                <circle key={i} cx={cx} cy={cy} r={r} fill={color} opacity={0.55 + (i % 4) * 0.15} />
              ))}
            </svg>
            <span className="text-4xl font-extrabold tracking-tight" style={{ color }}>
              PCM
            </span>
          </div>

          {/* GÜVENLİK: action sunucuda hiçbir alanı okumaz/saklamaz; yalnızca olayı işaretler */}
          <form action={`/api/sim/s/${token}`} method="POST" className="space-y-4">
            <input
              type="text"
              name="username"
              autoComplete="off"
              placeholder={t.username}
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm text-slate-800 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
            />
            <input
              type="password"
              name="password"
              autoComplete="off"
              placeholder={t.password}
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm text-slate-800 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
            />

            <div className="flex flex-col items-center gap-1 pt-1 text-sm">
              <a href="#" className="hover:underline" style={{ color }}>{t.unlock}</a>
              <a href="#" className="hover:underline" style={{ color }}>{t.forgot}</a>
            </div>

            <div className="flex justify-center pt-3">
              <button
                type="submit"
                className="rounded-full px-12 py-3 text-sm font-semibold text-white shadow-md transition-opacity hover:opacity-90"
                style={{ backgroundColor: color }}
              >
                {t.signIn}
              </button>
            </div>
          </form>
        </div>
      </div>

      <footer className="relative px-6 pb-6 text-center text-[11px] leading-relaxed text-slate-400">
        <p>
          Copyright © {year} {companyName} | {companyName} IT - {t.rights}
        </p>
        <p className="mt-0.5">{t.browsers}</p>
      </footer>
    </main>
  );
}
