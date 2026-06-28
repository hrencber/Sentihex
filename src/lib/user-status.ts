// Çalışan eğitim durumunu TEK yerden hesaplar — admin/page, reports, users hepsi bunu kullanır

export type StatusKey = "completed" | "failed" | "video_done" | "in_progress" | "not_started";

export interface UserProgressLike {
  videoProgress: { watchedPct: number; completed: boolean } | null;
  phishingAttempts: { passed: boolean }[];
}

export function getUserStatus(user: UserProgressLike): StatusKey {
  const videoOk = user.videoProgress?.completed ?? false;
  const watchedPct = user.videoProgress?.watchedPct ?? 0;
  const attempt = user.phishingAttempts[0];

  if (attempt?.passed) return "completed";
  if (attempt && !attempt.passed) return "failed";
  if (videoOk) return "video_done";
  if (watchedPct > 0) return "in_progress";
  return "not_started";
}

export const STATUS_LABELS: Record<StatusKey, string> = {
  completed: "Tamamladı",
  failed: "Quiz Başarısız",
  video_done: "Video Tamamladı",
  in_progress: "Video İzleniyor",
  not_started: "Başlamadı",
};

export const STATUS_LABELS_EN: Record<StatusKey, string> = {
  completed: "Completed",
  failed: "Quiz Failed",
  video_done: "Video Done",
  in_progress: "Watching Video",
  not_started: "Not Started",
};

export function getStatusLabels(lang: string | null | undefined): Record<StatusKey, string> {
  return lang === "EN" ? STATUS_LABELS_EN : STATUS_LABELS;
}

export const STATUS_STYLES: Record<StatusKey, string> = {
  completed: "text-green-700 bg-green-100",
  failed: "text-red-700 bg-red-100",
  video_done: "text-blue-700 bg-blue-100",
  in_progress: "text-blue-700 bg-blue-100",
  not_started: "text-slate-500 bg-slate-100",
};
