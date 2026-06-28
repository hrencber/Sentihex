import { Trophy, Star, Zap, Target, Shield, Award, type LucideIcon } from "lucide-react";
import type { Badge, BadgeIconKey } from "@/lib/badges";

const ICONS: Record<BadgeIconKey, LucideIcon> = {
  trophy: Trophy,
  star: Star,
  zap: Zap,
  target: Target,
  shield: Shield,
  award: Award,
};

export default function BadgesGrid({
  badges,
  lang,
}: {
  badges: Badge[];
  lang: "TR" | "EN";
}) {
  if (badges.length === 0) return null;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
      {badges.map((b) => {
        const Icon = ICONS[b.icon];
        return (
          <div
            key={b.id}
            className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-sm transition-transform hover:-translate-y-0.5"
          >
            <div
              className={`mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br ${b.gradient} shadow-md`}
            >
              <Icon className="h-7 w-7 text-white" strokeWidth={2.2} />
            </div>
            <p className="text-sm font-semibold text-slate-900">
              {lang === "EN" ? b.titleEN : b.titleTR}
            </p>
            <p className="mt-1 text-xs leading-snug text-slate-500">
              {lang === "EN" ? b.descEN : b.descTR}
            </p>
          </div>
        );
      })}
    </div>
  );
}
