import { notFound } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { localizeDepartment } from "@/lib/department-list";
import { getStatusLabels, STATUS_STYLES, getUserStatus } from "@/lib/user-status";
import { requireAdmin } from "@/lib/auth/authorization";
import { formatDuration } from "@/lib/duration";
import ResendWelcomeButton from "./ResendWelcomeButton";
import ResetTwoFactorButton from "./ResetTwoFactorButton";
import ResetProgressDialog from "./ResetProgressDialog";
import SendResetDialog from "../SendResetDialog";
import EditUserDialog from "@/components/EditUserDialog";
import {
  ArrowLeft,
  User,
  Mail,
  Building2,
  Briefcase,
  Globe,
  Video,
  CheckCircle2,
  XCircle,
  ClipboardList,
  BadgeCheck,
  Smartphone,
} from "lucide-react";

const PAGE_LABELS = {
  TR: {
    back: "Kullanıcılara Dön",
    infoTitle: "Kullanıcı Bilgileri",
    name: "Ad Soyad",
    email: "E-posta",
    company: "Şirket",
    department: "Departman",
    langLabel: "Dil",
    langTR: "Türkçe",
    langEN: "İngilizce",
    twoFactor: "2FA",
    twoFactorOn: "Aktif",
    twoFactorOff: "Henüz kurulmadı (ilk girişte kurulacak)",
    twoFactorOffOptional: "Kapalı (çalışanlar için isteğe bağlı)",
    videoTitle: "Video İlerlemesi",
    watchedPct: "İzlenme oranı",
    completed: "Tamamlandı",
    completedAt: "Tamamlanma:",
    videoNone: "Video henüz izlenmemiş.",
    videoDuration: "Video tamamlama süresi",
    totalDuration: "Toplam tamamlama süresi",
    quizDuration: "Süre",
    tabSwitchesLabel: "Sekme değişimi",
    quizTitle: "Quiz Denemeleri",
    attempt: (n: number) => `${n} deneme`,
    quizNone: "Quiz henüz denenmemiş.",
    attemptNo: (n: number) => `Deneme #${n}`,
    correct: (c: number, t: number) => `${c}/${t} doğru`,
    passed: "Geçti",
    failed: "Kaldı",
    locale: "tr-TR",
    videoPct: (p: number) => `%${Math.round(p)}`,
  },
  EN: {
    back: "Back to Users",
    infoTitle: "User Information",
    name: "Full Name",
    email: "Email",
    company: "Company",
    department: "Department",
    langLabel: "Language",
    langTR: "Turkish",
    langEN: "English",
    twoFactor: "2FA",
    twoFactorOn: "Active",
    twoFactorOff: "Not set up yet (will be set up on first sign-in)",
    twoFactorOffOptional: "Off (optional for employees)",
    videoTitle: "Video Progress",
    watchedPct: "Watch percentage",
    completed: "Completed",
    completedAt: "Completed at:",
    videoNone: "Video not watched yet.",
    videoDuration: "Video completion time",
    totalDuration: "Total completion time",
    quizDuration: "Duration",
    tabSwitchesLabel: "Tab switches",
    quizTitle: "Quiz Attempts",
    attempt: (n: number) => `${n} attempt${n !== 1 ? "s" : ""}`,
    quizNone: "Quiz not attempted yet.",
    attemptNo: (n: number) => `Attempt #${n}`,
    correct: (c: number, t: number) => `${c}/${t} correct`,
    passed: "Passed",
    failed: "Failed",
    locale: "en-US",
    videoPct: (p: number) => `${Math.round(p)}%`,
  },
} as const;

export default async function UserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdmin();

  const lang = session.language === "EN" ? "EN" : "TR";
  const L = PAGE_LABELS[lang];
  const statusLabels = getStatusLabels(lang);

  const { id } = await params;

  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      company: { select: { name: true } },
      videoProgress: true,
      phishingAttempts: { orderBy: { attemptNo: "asc" } },
    },
  });

  if (!user || (user.role !== "USER" && user.role !== "ADMIN")) notFound();

  const companies = await prisma.company.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });

  const statusInput = {
    videoProgress: user.videoProgress,
    // Geçilmiş deneme varsa o esas (tekrar çözümde kalmak tamamlamayı bozmaz), yoksa en son deneme
    phishingAttempts: [...user.phishingAttempts].sort(
      (a, b) => Number(b.passed) - Number(a.passed) || b.completedAt.getTime() - a.completedAt.getTime()
    ),
  };
  const status = getUserStatus(statusInput);

  const roleLabel = user.role === "ADMIN" ? (lang === "EN" ? "Admin" : "Yönetici") : (lang === "EN" ? "User" : "Kullanıcı");

  // Raporlama süreleri
  const vp = user.videoProgress;
  const videoDurationMs =
    vp?.startedAt && vp?.completedAt
      ? new Date(vp.completedAt).getTime() - new Date(vp.startedAt).getTime()
      : null;
  const passedAttempt = user.phishingAttempts.find((a) => a.passed);
  const totalDurationMs =
    vp?.startedAt && passedAttempt
      ? new Date(passedAttempt.completedAt).getTime() - new Date(vp.startedAt).getTime()
      : null;
  // Saniyeyi "d dk s sn" biçimine çevirir (kısa süreler için)
  const fmtSecs = (secs: number): string => {
    if (secs < 60) return lang === "EN" ? `${secs}s` : `${secs} sn`;
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return lang === "EN" ? `${m}m ${s}s` : `${m} dk ${s} sn`;
  };

  const infoRows = [
    { icon: User, label: L.name, value: user.name },
    { icon: Mail, label: L.email, value: user.email },
    { icon: BadgeCheck, label: lang === "EN" ? "Role" : "Rol", value: roleLabel },
    { icon: Building2, label: L.company, value: user.company?.name ?? "—" },
    { icon: Briefcase, label: L.department, value: localizeDepartment(user.department, lang) ?? "—" },
    { icon: Globe, label: L.langLabel, value: user.language === "EN" ? L.langEN : L.langTR },
    {
      icon: Smartphone,
      label: L.twoFactor,
      value: user.totpEnabled
        ? `${L.twoFactorOn}${user.totpEnabledAt ? ` (${new Date(user.totpEnabledAt).toLocaleDateString(L.locale)})` : ""}`
        : user.role === "USER"
          ? L.twoFactorOffOptional
          : L.twoFactorOff,
    },
  ];

  return (
    <div className="p-8 max-w-3xl">
        <Link
          href="/admin/users"
          className="mb-6 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-800 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          {L.back}
        </Link>

        <div className="mb-8 flex flex-wrap items-center gap-4">
          <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 text-xl font-bold text-blue-700 ring-2 ring-blue-200">
            {user.name.trim()[0]?.toLocaleUpperCase("tr-TR") ?? "?"}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{user.name}</h1>
            <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs ${STATUS_STYLES[status]}`}>
              {statusLabels[status]}
            </span>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <EditUserDialog
              user={{
                id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                department: user.department,
                position: user.position,
                language: user.language,
                companyId: user.companyId,
                isActive: user.isActive,
              }}
              lang={lang}
              companies={companies}
              isFounder={session.role === "FOUNDER"}
            />
            <SendResetDialog userId={user.id} lang={lang} userName={user.name} />
            <ResendWelcomeButton userId={user.id} lang={lang} />
            {/* ADMIN yalnızca çalışanların ilerlemesini sıfırlayabilir (sunucuda da kontrol edilir) */}
            {(user.role === "USER" || session.role === "FOUNDER") && (
              <ResetProgressDialog userId={user.id} userName={user.name} lang={lang} />
            )}
            {/* ADMIN hesaplarının 2FA'sını yalnızca FOUNDER sıfırlayabilir (sunucuda da kontrol edilir) */}
            {(user.totpEnabled || user.totpSecret) && (user.role === "USER" || session.role === "FOUNDER") && (
              <ResetTwoFactorButton userId={user.id} lang={lang} />
            )}
          </div>
        </div>

        {/* Info card */}
        <div className="mb-6 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="border-b border-slate-100 px-6 py-4">
            <p className="text-sm font-semibold text-slate-900">{L.infoTitle}</p>
          </div>
          <div className="divide-y divide-slate-100">
            {infoRows.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center gap-4 px-6 py-3">
                <Icon className="h-4 w-4 flex-shrink-0 text-slate-400" />
                <span className="w-28 text-xs text-slate-400">{label}</span>
                <span className="text-sm text-slate-800">{value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Video progress */}
        <div className="mb-6 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
            <Video className="h-4 w-4 text-slate-400" />
            <p className="text-sm font-semibold text-slate-900">{L.videoTitle}</p>
          </div>
          <div className="px-6 py-4">
            {user.videoProgress ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-500">{L.watchedPct}</span>
                  <span className={user.videoProgress.completed ? "font-medium text-green-600" : "text-slate-700"}>
                    {L.videoPct(user.videoProgress.watchedPct)}
                    {user.videoProgress.completed && ` — ${L.completed}`}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${user.videoProgress.completed ? "bg-green-500" : "bg-blue-500"}`}
                    style={{ width: `${user.videoProgress.watchedPct}%` }}
                  />
                </div>
                {user.videoProgress.completedAt && (
                  <p className="text-xs text-slate-400">
                    {L.completedAt}{" "}
                    {new Date(user.videoProgress.completedAt).toLocaleDateString(L.locale, {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                )}
                {(videoDurationMs !== null || totalDurationMs !== null) && (
                  <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 border-t border-slate-100 pt-2 text-xs">
                    {videoDurationMs !== null && (
                      <span className="text-slate-500">
                        {L.videoDuration}:{" "}
                        <strong className="text-slate-700">{formatDuration(videoDurationMs, lang)}</strong>
                      </span>
                    )}
                    {totalDurationMs !== null && (
                      <span className="text-slate-500">
                        {L.totalDuration}:{" "}
                        <strong className="text-slate-700">{formatDuration(totalDurationMs, lang)}</strong>
                      </span>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-slate-500">{L.videoNone}</p>
            )}
          </div>
        </div>

        {/* Quiz attempts */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
            <ClipboardList className="h-4 w-4 text-slate-400" />
            <p className="text-sm font-semibold text-slate-900">{L.quizTitle}</p>
            <span className="ml-auto rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">
              {L.attempt(user.phishingAttempts.length)}
            </span>
          </div>
          {user.phishingAttempts.length === 0 ? (
            <p className="px-6 py-4 text-sm text-slate-500">{L.quizNone}</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {user.phishingAttempts.map((a) => (
                <div key={a.id} className="flex items-center gap-4 px-6 py-3">
                  <div
                    className={`flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full ${
                      a.passed ? "bg-green-100" : "bg-red-100"
                    }`}
                  >
                    {a.passed ? (
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-red-500" />
                    )}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-slate-800">
                      <span className="font-medium">{L.attemptNo(a.attemptNo)}</span>
                      <span className={`ml-2 ${a.passed ? "text-green-600" : "text-red-600"}`}>
                        {L.correct(a.correct, a.total)}
                      </span>
                    </p>
                    <p className="text-xs text-slate-400">
                      {new Date(a.completedAt).toLocaleDateString(L.locale, {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                    {(a.durationSec != null || a.tabSwitches > 0) && (
                      <p className="mt-0.5 flex flex-wrap gap-x-4 text-xs text-slate-400">
                        {a.durationSec != null && (
                          <span>
                            {L.quizDuration}: <strong className="text-slate-600">{fmtSecs(a.durationSec)}</strong>
                          </span>
                        )}
                        <span className={a.tabSwitches > 0 ? "text-amber-600" : ""}>
                          {L.tabSwitchesLabel}: <strong>{a.tabSwitches}</strong>
                        </span>
                      </p>
                    )}
                  </div>
                  <span className={`text-xs font-medium ${a.passed ? "text-green-600" : "text-red-500"}`}>
                    {a.passed ? L.passed : L.failed}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
    </div>
  );
}
