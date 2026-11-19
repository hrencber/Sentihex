import { scenarios as BASE_SCENARIOS, type LocalizedText, type ScenarioMeta } from "@/lib/scenarios-meta";
import { PASS_RATIO } from "@/lib/quiz";
import { getPhishingSettings } from "@/lib/builtin-training";

// Phishing Awareness quiz'inin admin tarafından düzenlenebilen ayarları.
// Senaryoların görselleri (e-posta/SMS) kodda kalır; metinleri (başlık, ipucu,
// sonuç başlığı, açıklama) TR/EN olarak ezilebilir, senaryolar açılıp kapatılabilir
// ve geçme yüzdesi değiştirilebilir. Ayar yoksa varsayılanlar kullanılır.

export const EDITABLE_FIELDS = ["title", "hint", "resultTitle", "explanation"] as const;
export type EditableField = (typeof EDITABLE_FIELDS)[number];

export type QuizConfig = {
  disabled?: string[];
  overrides?: Record<string, Partial<Record<EditableField, LocalizedText>>>;
};

export function parseQuizConfig(raw: unknown): QuizConfig {
  if (!raw || typeof raw !== "object") return {};
  const r = raw as QuizConfig;
  return {
    disabled: Array.isArray(r.disabled) ? r.disabled.filter((x) => typeof x === "string") : [],
    overrides: r.overrides && typeof r.overrides === "object" ? r.overrides : {},
  };
}

/** Ezilen metinleri uygulanmış tüm senaryolar (sırası korunur). */
export function applyOverrides(config: QuizConfig): ScenarioMeta[] {
  return BASE_SCENARIOS.map((s) => {
    const o = config.overrides?.[s.id];
    if (!o) return s;
    const next = { ...s };
    for (const f of EDITABLE_FIELDS) {
      const v = o[f];
      if (v && (v.TR?.trim() || v.EN?.trim())) {
        next[f] = { TR: v.TR?.trim() || s[f].TR, EN: v.EN?.trim() || s[f].EN };
      }
    }
    return next;
  });
}

export async function getQuizSettings(): Promise<{
  passRatio: number;
  passPct: number;
  config: QuizConfig;
  /** Tüm senaryolar (metinleri ezilmiş) */
  all: ScenarioMeta[];
  /** Quiz'de sorulan (kapatılmamış) senaryolar */
  active: ScenarioMeta[];
}> {
  const s = await getPhishingSettings();
  const config = parseQuizConfig(s?.quizConfig);
  const passPct = s?.passPct && s.passPct > 0 && s.passPct <= 100 ? s.passPct : Math.round(PASS_RATIO * 100);
  const all = applyOverrides(config);
  const disabled = new Set(config.disabled ?? []);
  let active = all.filter((x) => !disabled.has(x.id));
  if (active.length === 0) active = all; // hepsi kapatılamaz — güvenli varsayılan
  return { passRatio: passPct / 100, passPct, config, all, active };
}

/** Admin senaryo düzenleyicisi için düz veri (Eğitimler ve Quiz Senaryoları sayfalarında ortak). */
export function buildScenarioEditItems(quiz: { all: ScenarioMeta[]; config: QuizConfig }) {
  const disabled = new Set(quiz.config.disabled ?? []);
  const pick = (x: ScenarioMeta) =>
    Object.fromEntries(EDITABLE_FIELDS.map((f) => [f, { TR: x[f].TR, EN: x[f].EN }])) as Record<EditableField, LocalizedText>;
  return quiz.all.map((s) => {
    const base = BASE_SCENARIOS.find((b) => b.id === s.id)!;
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
}
