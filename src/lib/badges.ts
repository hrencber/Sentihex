export type BadgeId =
  | "completed"
  | "perfect"
  | "first_try"
  | "persistent"
  | "fast_finisher"
  | "sharp_eye";

export type BadgeIconKey =
  | "trophy"
  | "star"
  | "zap"
  | "target"
  | "shield"
  | "award";

export type Badge = {
  id: BadgeId;
  icon: BadgeIconKey;
  gradient: string; // tailwind gradient sınıfları
  titleTR: string;
  titleEN: string;
  descTR: string;
  descEN: string;
};

const ALL_BADGES: Record<BadgeId, Badge> = {
  completed: {
    id: "completed",
    icon: "shield",
    gradient: "from-emerald-400 to-green-600",
    titleTR: "Eğitim Tamamlandı",
    titleEN: "Training Complete",
    descTR: "Phishing Awareness eğitimini başarıyla bitirdin.",
    descEN: "You finished the Phishing Awareness training.",
  },
  perfect: {
    id: "perfect",
    icon: "star",
    gradient: "from-amber-400 to-yellow-600",
    titleTR: "Mükemmel Skor",
    titleEN: "Perfect Score",
    descTR: "Quizdeki tüm soruları doğru yanıtladın.",
    descEN: "You answered every quiz question correctly.",
  },
  first_try: {
    id: "first_try",
    icon: "zap",
    gradient: "from-sky-400 to-blue-600",
    titleTR: "İlk Denemede",
    titleEN: "First-Try Ace",
    descTR: "Quizi ilk denemende geçtin.",
    descEN: "You passed the quiz on your first attempt.",
  },
  persistent: {
    id: "persistent",
    icon: "target",
    gradient: "from-violet-400 to-purple-600",
    titleTR: "Azimli",
    titleEN: "Persistent",
    descTR: "Pes etmedin ve sonunda başardın.",
    descEN: "You didn't give up and made it in the end.",
  },
  fast_finisher: {
    id: "fast_finisher",
    icon: "zap",
    gradient: "from-pink-400 to-rose-600",
    titleTR: "Hızlı Bitiren",
    titleEN: "Fast Finisher",
    descTR: "Eğitimi aynı gün içinde tamamladın.",
    descEN: "You completed the training within a day.",
  },
  sharp_eye: {
    id: "sharp_eye",
    icon: "award",
    gradient: "from-cyan-400 to-teal-600",
    titleTR: "Keskin Göz",
    titleEN: "Sharp Eye",
    descTR: "Yüksek doğrulukla phishing tuzaklarını yakaladın.",
    descEN: "You spotted phishing traps with high accuracy.",
  },
};

/**
 * Kullanıcının mevcut verisinden kazanılan rozetleri hesaplar.
 * Ekstra tablo gerekmez; quiz denemesi + video ilerlemesinden türetilir.
 */
export function computeBadges(input: {
  passed: boolean;
  correct: number;
  total: number;
  attemptNo: number;
  videoCompleted: boolean;
  // İsteğe bağlı: hız rozeti için ilk kayıt ve tamamlama zamanı
  createdAt?: Date | null;
  completedAt?: Date | null;
}): Badge[] {
  const earned: BadgeId[] = [];
  if (!input.passed) return [];

  earned.push("completed");

  const ratio = input.total > 0 ? input.correct / input.total : 0;
  if (input.correct === input.total && input.total > 0) earned.push("perfect");
  if (input.attemptNo === 1) earned.push("first_try");
  if (input.attemptNo >= 3) earned.push("persistent");
  if (ratio >= 0.9 && input.correct !== input.total) earned.push("sharp_eye");

  // Hız rozeti: kayıt ile tamamlama arasında < 24 saat
  if (input.createdAt && input.completedAt) {
    const diffMs = new Date(input.completedAt).getTime() - new Date(input.createdAt).getTime();
    if (diffMs >= 0 && diffMs <= 24 * 60 * 60 * 1000) earned.push("fast_finisher");
  }

  return earned.map((id) => ALL_BADGES[id]);
}
