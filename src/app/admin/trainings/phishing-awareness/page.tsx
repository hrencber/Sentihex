import Link from "next/link";
import { ArrowLeft, BarChart3, ShieldAlert } from "lucide-react";
import { requireFounder } from "@/lib/auth/authorization";
import { getPhishingSettings, phishingVideoSrc } from "@/lib/builtin-training";
import { EDITABLE_FIELDS, getQuizSettings } from "@/lib/phishing-quiz";
import { scenarios as BASE } from "@/lib/scenarios-meta";
import { PhishingSettingsForm, PhishingVideoSlot, QuizScenarioEditor, type ScenarioEditData } from "./PhishingEditors";

// Admin > Eğitimler > Phishing Awareness (yerleşik eğitim): video, son tarih,
// geçme yüzdesi ve quiz senaryolarının düzenlenmesi.
export default async function PhishingTrainingAdminPage() {
  const session = await requireFounder();
  const ui = session.language === "EN" ? "EN" : "TR";

  const [settings, quiz, trUrl, enUrl] = await Promise.all([
    getPhishingSettings(),
    getQuizSettings(),
    phishingVideoSrc("TR"),
    phishingVideoSrc("EN"),
  ]);
  const disabled = new Set(quiz.config.disabled ?? []);

  const items: ScenarioEditData[] = quiz.all.map((s) => {
    const base = BASE.find((b) => b.id === s.id)!;
    const pick = (x: typeof s) =>
      Object.fromEntries(EDITABLE_FIELDS.map((f) => [f, { TR: x[f].TR, EN: x[f].EN }])) as ScenarioEditData["current"];
    return {
      id: s.id,
      kind: s.kind,
      correctAnswer: s.correctAnswer,
      enabled: !disabled.has(s.id),
      customized: !!quiz.config.overrides?.[s.id],
      current: pick(s),
      base: pick(base),
    };
  });

  const L =
    ui === "EN"
      ? {
          back: "Trainings",
          title: "Phishing Awareness Training",
          builtIn: "Built-in",
          sub: "Video → quiz → certificate. Shown to all employees under General.",
          video: "Training video",
          videoSub: "Employees watch the video in their interface language. Replace it with your own or keep the default.",
          settings: "Due date & passing score",
          quiz: "Quiz (test)",
          quizSub: (a: number, n: number) => `${a} of ${n} scenarios are asked. Open a scenario to edit its texts or turn it off.`,
          stats: "Scenario statistics",
        }
      : {
          back: "Eğitimler",
          title: "Phishing Farkındalık Eğitimi",
          builtIn: "Yerleşik",
          sub: "Video → quiz → sertifika. Genel altında tüm çalışanlara gösterilir.",
          video: "Eğitim videosu",
          videoSub: "Çalışanlar videoyu arayüz dillerinde izler. Kendi videonuzla değiştirebilir ya da varsayılanı kullanabilirsiniz.",
          settings: "Son tarih ve geçme notu",
          quiz: "Quiz (test)",
          quizSub: (a: number, n: number) => `${n} senaryodan ${a} tanesi soruluyor. Metinlerini düzenlemek ya da kapatmak için bir senaryoyu açın.`,
          stats: "Senaryo istatistikleri",
        };

  return (
    <div className="p-8 max-w-5xl">
      <Link
        href="/admin/trainings"
        className="mb-6 inline-flex items-center gap-2 text-sm text-slate-500 transition-colors hover:text-slate-800"
      >
        <ArrowLeft className="h-4 w-4" />
        {L.back}
      </Link>

      <div className="mb-6 flex items-start gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
          <ShieldAlert className="h-5 w-5" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900">{L.title}</h1>
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">{L.builtIn}</span>
          </div>
          <p className="mt-1 text-slate-500">{L.sub}</p>
        </div>
      </div>

      <div className="grid gap-6">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900">{L.video}</h2>
          <p className="mb-4 text-xs text-slate-500">{L.videoSub}</p>
          <div className="grid gap-4 md:grid-cols-2">
            <PhishingVideoSlot lang="TR" ui={ui} custom={!!settings?.videoTrPath} url={trUrl} durationSec={settings?.videoTrSec ?? null} />
            <PhishingVideoSlot lang="EN" ui={ui} custom={!!settings?.videoEnPath} url={enUrl} durationSec={settings?.videoEnSec ?? null} />
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-sm font-semibold text-slate-900">{L.settings}</h2>
          <PhishingSettingsForm
            key={settings?.updatedAt?.toISOString() ?? "new"}
            ui={ui}
            dueDate={settings?.dueDate ? settings.dueDate.toISOString().slice(0, 10) : null}
            passPct={quiz.passPct}
          />
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">{L.quiz}</h2>
              <p className="text-xs text-slate-500">{L.quizSub(quiz.active.length, quiz.all.length)}</p>
            </div>
            <Link
              href="/admin/quiz/phishing-awareness"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <BarChart3 className="h-3.5 w-3.5" />
              {L.stats}
            </Link>
          </div>
          <QuizScenarioEditor ui={ui} items={items} />
        </section>
      </div>
    </div>
  );
}
