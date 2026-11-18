"use client";

import { MEMBER_DEPARTMENTS, matchMemberDepartment } from "@/lib/department-list";

/**
 * Kullanıcı formlarında departman seçimi. Değer olarak departman anahtarı gönderilir
 * (`department` alanı); sunucu bunu departmentId'ye çevirir.
 * `current` eski serbest metin değer olabilir — TR/EN ad veya anahtarla eşlenir.
 */
export default function DepartmentSelect({
  lang,
  current,
  name = "department",
}: {
  lang: "TR" | "EN";
  current?: string | null;
  name?: string;
}) {
  const matched = matchMemberDepartment(current);
  // Eşleşmeyen eski bir metin varsa kaybolmasın diye seçenek olarak korunur
  const legacy = current && !matched ? current : null;

  return (
    <select
      name={name}
      defaultValue={matched?.key ?? legacy ?? ""}
      className="w-full h-9 rounded-md bg-white border border-slate-300 text-slate-900 text-sm px-3"
    >
      <option value="">{lang === "EN" ? "— Not assigned —" : "— Atanmadı —"}</option>
      {MEMBER_DEPARTMENTS.map((d) => (
        <option key={d.key} value={d.key}>
          {lang === "EN" ? d.nameEn : d.nameTr}
        </option>
      ))}
      {legacy && <option value={legacy}>{legacy}</option>}
    </select>
  );
}
