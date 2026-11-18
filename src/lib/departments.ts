import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { matchMemberDepartment } from "@/lib/department-list";

export type ContentLang = "TR" | "EN";

export type DepartmentInfo = {
  id: string;
  key: string;
  nameTr: string;
  nameEn: string;
  isGeneral: boolean;
  sortOrder: number;
};

/** Sabit departman listesi (migration ile seed'lenir), sıralı. İstek başına bir kez okunur. */
export const listDepartments = cache(async (): Promise<DepartmentInfo[]> => {
  return prisma.department.findMany({ orderBy: { sortOrder: "asc" } });
});

/** Arayüz diline göre departman adı. */
export function departmentName(d: Pick<DepartmentInfo, "nameTr" | "nameEn">, lang: string): string {
  return lang === "EN" ? d.nameEn : d.nameTr;
}

/**
 * Serbest metin departman değerini (Excel içe aktarma vb.) bir departmana eşler:
 * anahtar, Türkçe ya da İngilizce ad — büyük/küçük harf duyarsız.
 */
export function matchDepartment(raw: string | null | undefined, all: DepartmentInfo[]): DepartmentInfo | null {
  const v = (raw ?? "").trim().toLocaleLowerCase("tr-TR");
  if (!v) return null;
  return (
    all.find(
      (d) =>
        d.key === v ||
        d.nameTr.toLocaleLowerCase("tr-TR") === v ||
        d.nameEn.toLocaleLowerCase("tr-TR") === v
    ) ?? null
  );
}

/**
 * Kullanıcının göreceği eğitim içerik dili: şirketinin dili (şirketi yoksa TR).
 */
export async function contentLangForCompany(companyId: string | null | undefined): Promise<ContentLang> {
  if (!companyId) return "TR";
  const c = await prisma.company.findUnique({ where: { id: companyId }, select: { language: true } });
  return c?.language === "EN" ? "EN" : "TR";
}

/**
 * Formdan / Excel'den gelen departman değerini (anahtar, TR veya EN ad) DB alanlarına çevirir.
 * Eşleşirse departmentId set edilir ve eski `department` metin alanı İngilizce adla
 * aynalanır (mevcut raporlar/exportlar bu alanı okur). Eşleşmezse metin olduğu gibi kalır.
 */
export async function resolveDepartmentFields(
  raw: string | null | undefined
): Promise<{ departmentId: string | null; department: string | null }> {
  const text = (raw ?? "").trim();
  if (!text) return { departmentId: null, department: null };
  const opt = matchMemberDepartment(text);
  if (!opt) return { departmentId: null, department: text };
  const d = await prisma.department.findUnique({ where: { key: opt.key }, select: { id: true, nameEn: true } });
  return d ? { departmentId: d.id, department: d.nameEn } : { departmentId: null, department: text };
}
