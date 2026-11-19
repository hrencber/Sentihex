import { prisma } from "@/lib/prisma";
import { getUserStatus } from "@/lib/user-status";
import { getPhishingSettings } from "@/lib/builtin-training";
import { trainingText } from "@/lib/trainings";

// Admin Genel Bakış: eğitim portalı istatistikleri (isteğe bağlı şirket filtresi).
// Atama kuralı kullanıcı tarafıyla aynı: Phishing Awareness herkese; video eğitimleri
// yayında + şirket dili = eğitim dili + (Genel ya da çalışanın departmanı).

export type TrainingRow = {
  id: string; // "phishing" ya da Training.id
  title: string;
  builtIn: boolean;
  language: string; // "TR" | "EN" | "TR · EN"
  assigned: number;
  completed: number;
  inProgress: number;
  overdue: number;
  dueDate: Date | null;
};

export type DepartmentRow = {
  key: string;
  nameTr: string;
  nameEn: string;
  employees: number;
  assignments: number;
  completed: number;
};

export async function getTrainingOverview(companyId: string | null, ui: string = "TR") {
  const now = new Date();
  const [employees, trainings, departments, phishing] = await Promise.all([
    prisma.user.findMany({
      where: { role: "USER", isActive: true, ...(companyId ? { companyId } : {}) },
      select: {
        id: true,
        departmentId: true,
        company: { select: { language: true } },
        videoProgress: { select: { watchedPct: true, completed: true } },
        phishingAttempts: { orderBy: [{ passed: "desc" }, { completedAt: "desc" }], take: 1, select: { passed: true } },
      },
    }),
    prisma.training.findMany({
      where: { published: true },
      orderBy: { createdAt: "desc" },
      include: {
        departments: { select: { departmentId: true, department: { select: { isGeneral: true } } } },
        videos: { select: { id: true, language: true } },
      },
    }),
    prisma.department.findMany({ where: { isGeneral: false }, orderBy: { sortOrder: "asc" } }),
    getPhishingSettings(),
  ]);

  const videoIds = trainings.flatMap((t) => t.videos.map((v) => v.id));
  const progress =
    videoIds.length && employees.length
      ? await prisma.trainingVideoProgress.findMany({
          where: { videoId: { in: videoIds }, userId: { in: employees.map((e) => e.id) } },
          select: { userId: true, videoId: true, completed: true },
        })
      : [];
  const prog = new Map<string, Map<string, boolean>>();
  for (const p of progress) {
    if (!prog.has(p.userId)) prog.set(p.userId, new Map());
    prog.get(p.userId)!.set(p.videoId, p.completed);
  }

  // Çalışan başına atama / tamamlama (departman tablosu ve genel oran için)
  const perUser = new Map<string, { assigned: number; completed: number; overdue: number }>();
  const bump = (uid: string, done: boolean, late: boolean) => {
    const r = perUser.get(uid) ?? { assigned: 0, completed: 0, overdue: 0 };
    r.assigned++;
    if (done) r.completed++;
    else if (late) r.overdue++;
    perUser.set(uid, r);
  };

  const rows: TrainingRow[] = [];

  // Yerleşik Phishing Awareness — tüm çalışanlar
  const phishingDue = phishing?.dueDate ?? null;
  const phishingLate = !!phishingDue && phishingDue < now;
  const ph: TrainingRow = {
    id: "phishing",
    title: "Phishing Awareness",
    builtIn: true,
    language: "TR · EN",
    assigned: 0,
    completed: 0,
    inProgress: 0,
    overdue: 0,
    dueDate: phishingDue,
  };
  for (const e of employees) {
    const st = getUserStatus(e);
    const done = st === "completed";
    ph.assigned++;
    if (done) ph.completed++;
    else if (st !== "not_started") ph.inProgress++;
    if (!done && phishingLate) ph.overdue++;
    bump(e.id, done, phishingLate);
  }
  rows.push(ph);

  for (const t of trainings) {
    const deptIds = t.departments.map((d) => d.departmentId);
    const general = t.departments.some((d) => d.department.isGeneral);
    const late = !!t.dueDate && t.dueDate < now;
    const row: TrainingRow = {
      id: t.id,
      title: trainingText(t, ui).title,
      builtIn: false,
      language: t.language === "BOTH" ? "TR · EN" : t.language,
      assigned: 0,
      completed: 0,
      inProgress: 0,
      overdue: 0,
      dueDate: t.dueDate,
    };
    for (const e of employees) {
      const lang = e.company?.language === "EN" ? "EN" : "TR";
      // Eğitim çalışanın (şirketinin) dilinde sunuluyor mu? Tamamlama o dildeki videolara göre.
      if (t.language !== "BOTH" && t.language !== lang) continue;
      if (!general && !(e.departmentId && deptIds.includes(e.departmentId))) continue;
      const vids = t.videos.filter((v) => v.language === lang);
      const um = prog.get(e.id);
      const done = vids.length > 0 && vids.every((v) => um?.get(v.id) === true);
      row.assigned++;
      if (done) row.completed++;
      else if (vids.some((v) => um?.has(v.id))) row.inProgress++;
      if (!done && late) row.overdue++;
      bump(e.id, done, late);
    }
    rows.push(row);
  }

  const deptRows: DepartmentRow[] = departments.map((d) => {
    const members = employees.filter((e) => e.departmentId === d.id);
    let assignments = 0;
    let completed = 0;
    for (const m of members) {
      const r = perUser.get(m.id);
      assignments += r?.assigned ?? 0;
      completed += r?.completed ?? 0;
    }
    return { key: d.key, nameTr: d.nameTr, nameEn: d.nameEn, employees: members.length, assignments, completed };
  });
  const noDept = employees.filter((e) => !e.departmentId).length;

  let assignments = 0;
  let completedAssignments = 0;
  let overdueAssignments = 0;
  let fullyDone = 0;
  for (const e of employees) {
    const r = perUser.get(e.id);
    if (!r) continue;
    assignments += r.assigned;
    completedAssignments += r.completed;
    overdueAssignments += r.overdue;
    if (r.assigned > 0 && r.completed === r.assigned) fullyDone++;
  }

  const incompletePhishing = ph.assigned - ph.completed;

  return {
    employeeCount: employees.length,
    publishedTrainings: trainings.length + 1, // + Phishing Awareness
    assignments,
    completedAssignments,
    overdueAssignments,
    fullyDone,
    completionPct: assignments ? Math.round((completedAssignments / assignments) * 100) : 0,
    rows,
    deptRows,
    noDept,
    incompletePhishing,
  };
}
